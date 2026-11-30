import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  ExternalLink,
  ListChecks,
  Plus,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { ROUND_STATUSES, type RoundStatus } from '@/types/domain';
import { useAuth } from '@/features/auth/AuthProvider';
import { useChangeApplicationStatus } from '@/hooks/useApplications';
import {
  createSelectionRound,
  deleteSelectionRound,
  listSelectionRounds,
  reorderSelectionRounds,
  updateSelectionRound,
  type SelectionRound,
} from '@/services/selectionRounds';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export function SelectionRoundsTab({ applicationId }: { applicationId: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const changeAppStatus = useChangeApplicationStatus();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SelectionRound | null>(null);
  const [roundName, setRoundName] = useState('');
  const [description, setDescription] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [duration, setDuration] = useState('');
  const [venue, setVenue] = useState('');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [topics, setTopics] = useState('');
  const [instructions, setInstructions] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<RoundStatus>('Pending');

  const [rejectPromptOpen, setRejectPromptOpen] = useState(false);

  const { data: rounds = [], isLoading } = useQuery({
    queryKey: ['selection-rounds', applicationId],
    queryFn: () => listSelectionRounds(applicationId),
  });

  const openNew = () => {
    setEditing(null);
    setRoundName('');
    setDescription('');
    setScheduledAt('');
    setDuration('');
    setVenue('');
    setMeetingUrl('');
    setTopics('');
    setInstructions('');
    setNotes('');
    setStatus('Pending');
    setModalOpen(true);
  };

  const openEdit = (r: SelectionRound) => {
    setEditing(r);
    setRoundName(r.round_name);
    setDescription(r.description ?? '');
    setScheduledAt(r.scheduled_at ? r.scheduled_at.slice(0, 16) : '');
    setDuration(r.duration_minutes ? String(r.duration_minutes) : '');
    setVenue(r.venue ?? '');
    setMeetingUrl(r.meeting_url ?? '');
    setTopics(r.preparation_topics ?? '');
    setInstructions(r.instructions ?? '');
    setNotes(r.notes ?? '');
    setStatus(r.status);
    setModalOpen(true);
  };

  const saveMut = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Not signed in');
      const payload = {
        round_name: roundName.trim(),
        description: description.trim() || null,
        scheduled_at: scheduledAt ? new Date(scheduledAt).toISOString() : null,
        duration_minutes: duration ? Number(duration) : null,
        venue: venue.trim() || null,
        meeting_url: meetingUrl.trim() || null,
        preparation_topics: topics.trim() || null,
        instructions: instructions.trim() || null,
        notes: notes.trim() || null,
        status,
      };
      if (editing) {
        return updateSelectionRound(editing.id, user.id, applicationId, payload, editing.status);
      }
      return createSelectionRound(user.id, applicationId, {
        ...payload,
        display_order: rounds.length,
      });
    },
    onSuccess: (saved) => {
      void qc.invalidateQueries({ queryKey: ['selection-rounds', applicationId] });
      void qc.invalidateQueries({ queryKey: ['applications'] });
      void qc.invalidateQueries({ queryKey: ['timeline', applicationId] });
      setModalOpen(false);
      toast.success(editing ? 'Round updated' : 'Round added');
      if (saved.status === 'Failed') {
        setRejectPromptOpen(true);
      }
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Save failed'),
  });

  const handleQuickStatus = async (r: SelectionRound, nextStatus: RoundStatus) => {
    if (!user) return;
    await updateSelectionRound(r.id, user.id, applicationId, { status: nextStatus }, r.status);
    void qc.invalidateQueries({ queryKey: ['selection-rounds', applicationId] });
    void qc.invalidateQueries({ queryKey: ['applications'] });
    void qc.invalidateQueries({ queryKey: ['timeline', applicationId] });
    toast.success(`Round marked ${nextStatus}`);
    if (nextStatus === 'Failed') {
      setRejectPromptOpen(true);
    }
  };

  const moveRound = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= rounds.length) return;
    const copy = [...rounds];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    await reorderSelectionRounds(copy.map((r) => r.id));
    void qc.invalidateQueries({ queryKey: ['selection-rounds', applicationId] });
  };

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading selection rounds...</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Selection Rounds</h2>
          <p className="text-xs text-secondary-foreground">
            Define custom recruitment stages, schedules, topics, and outcomes.
          </p>
        </div>
        <Button size="sm" onClick={openNew} className="gap-1.5">
          <Plus className="h-4 w-4" />
          Add Round
        </Button>
      </div>

      {rounds.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No selection rounds yet"
          description="Add custom rounds such as Aptitude Test, Coding Assessment, Technical Interview, or HR."
          action={
            <Button size="sm" onClick={openNew} className="gap-1.5">
              <Plus className="h-4 w-4" />
              Add First Round
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {rounds.map((r, idx) => (
            <Card key={r.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">#{idx + 1}</span>
                    <CardTitle>{r.round_name}</CardTitle>
                    <StatusBadge status={r.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      aria-label={`Status for ${r.round_name}`}
                      value={r.status}
                      onChange={(e) => void handleQuickStatus(r, e.target.value as RoundStatus)}
                      className="h-7 rounded border border-border bg-elevated px-2 text-xs text-foreground"
                    >
                      {ROUND_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      disabled={idx === 0}
                      onClick={() => void moveRound(idx, -1)}
                      aria-label="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      disabled={idx === rounds.length - 1}
                      onClick={() => void moveRound(idx, 1)}
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => openEdit(r)}>
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-red-400 hover:text-red-400"
                      onClick={async () => {
                        await deleteSelectionRound(r.id);
                        void qc.invalidateQueries({ queryKey: ['selection-rounds', applicationId] });
                        toast.success('Round deleted');
                      }}
                      aria-label="Delete round"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-1.5 text-xs text-secondary-foreground">
                {r.scheduled_at && (
                  <p className="inline-flex items-center gap-1.5 font-mono text-foreground mr-4">
                    <CalendarClock className="h-3.5 w-3.5 text-accent-accessible" />
                    {format(new Date(r.scheduled_at), 'dd MMM yyyy, HH:mm')}
                    {r.duration_minutes ? ` (${r.duration_minutes} mins)` : ''}
                  </p>
                )}
                {r.venue && <span>Venue: {r.venue}</span>}
                {r.meeting_url && (
                  <a
                    href={r.meeting_url}
                    target="_blank"
                    rel="noreferrer"
                    className="ml-3 inline-flex items-center gap-1 text-accent-accessible hover:underline"
                  >
                    Meeting Link <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {r.preparation_topics && (
                  <p>
                    <span className="font-medium text-foreground">Topics:</span>{' '}
                    {r.preparation_topics}
                  </p>
                )}
                {r.notes && <p className="text-muted-foreground">{r.notes}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Round Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Selection Round' : 'Add Selection Round'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-secondary-foreground">Round Name *</label>
                <Input
                  placeholder="e.g. Online Coding Assessment"
                  value={roundName}
                  onChange={(e) => setRoundName(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-secondary-foreground">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as RoundStatus)}
                  className="flex h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
                >
                  {ROUND_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-secondary-foreground">
                  Scheduled Date &amp; Time
                </label>
                <Input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-secondary-foreground">
                  Duration (minutes)
                </label>
                <Input
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-secondary-foreground">Venue</label>
                <Input
                  placeholder="Online / Placement Hall 2"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-secondary-foreground">
                  Meeting Link
                </label>
                <Input
                  type="url"
                  placeholder="https://..."
                  value={meetingUrl}
                  onChange={(e) => setMeetingUrl(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-secondary-foreground">
                Topics to Prepare
              </label>
              <Input value={topics} onChange={(e) => setTopics(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-secondary-foreground">Instructions</label>
              <textarea
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-secondary-foreground">Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!roundName.trim() || saveMut.isPending}
              onClick={() => saveMut.mutate()}
            >
              {saveMut.isPending ? 'Saving...' : 'Save Round'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={rejectPromptOpen}
        onOpenChange={setRejectPromptOpen}
        title="Round marked as Failed"
        description="Would you like to update the overall application status to Rejected?"
        confirmLabel="Mark Application Rejected"
        destructive
        onConfirm={async () => {
          await changeAppStatus.mutateAsync({
            id: applicationId,
            status: 'Rejected',
            note: 'Updated after selection round marked Failed',
          });
          setRejectPromptOpen(false);
        }}
      />
    </div>
  );
}

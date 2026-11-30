import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Copy, MessageSquareText, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/AuthProvider';
import { htmlToPlainText, sanitiseHtml } from '@/lib/sanitize';
import {
  COMMUNICATION_TYPES,
  createCommunication,
  deleteCommunication,
  listCommunications,
  updateCommunication,
  type CommunicationType,
} from '@/services/communications';
import { RichTextEditor } from '@/components/forms/RichTextEditor';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/common/EmptyState';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export function CommunicationsTab({
  applicationId,
  isCampus,
}: {
  applicationId: string;
  isCampus: boolean;
}) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [commType, setCommType] = useState<CommunicationType>(
    isCampus ? 'TNP Announcement' : 'Recruiter Email',
  );
  const [sender, setSender] = useState('');
  const [source, setSource] = useState('');
  const [receivedAt, setReceivedAt] = useState(() => new Date().toISOString().slice(0, 16));
  const [content, setContent] = useState('');

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['communications', applicationId],
    queryFn: () => listCommunications(applicationId),
  });

  const createMut = useMutation({
    mutationFn: () =>
      createCommunication(user!.id, applicationId, {
        title,
        communication_type: commType,
        sender,
        source,
        received_at: new Date(receivedAt).toISOString(),
        content,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['communications', applicationId] });
      setModalOpen(false);
      setTitle('');
      setSender('');
      setSource('');
      setContent('');
      toast.success('Message saved');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Save failed'),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        (m.sender ?? '').toLowerCase().includes(q) ||
        htmlToPlainText(m.content).toLowerCase().includes(q),
    );
  }, [items, search]);

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading messages...</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search messages..."
            className="pl-8"
          />
        </div>
        <Button size="sm" onClick={() => setModalOpen(true)} className="gap-1.5">
          <Plus className="h-4 w-4" />
          {isCampus ? 'Add TNP Message' : 'Add Communication'}
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={MessageSquareText}
          title={isCampus ? 'No TNP messages recorded' : 'No communications recorded'}
          description="Preserve complete TNP notices, recruiter emails, or WhatsApp announcements here."
          action={
            <Button size="sm" onClick={() => setModalOpen(true)} className="gap-1.5">
              <Plus className="h-4 w-4" />
              Add Entry
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => (
            <Card key={m.id} className={m.is_pinned ? 'border-accent/50' : undefined}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle>{m.title}</CardTitle>
                      <span className="rounded border border-border bg-elevated px-2 py-0.5 text-xs text-secondary-foreground">
                        {m.communication_type}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {m.sender ? `From: ${m.sender} • ` : ''}
                      {format(new Date(m.received_at), 'dd MMM yyyy, HH:mm')}
                      {m.source ? ` • via ${m.source}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={async () => {
                        await updateCommunication(m.id, { is_pinned: !m.is_pinned });
                        void qc.invalidateQueries({ queryKey: ['communications', applicationId] });
                      }}
                      aria-label={m.is_pinned ? 'Unpin' : 'Pin'}
                    >
                      <Pin
                        className={`h-3.5 w-3.5 ${m.is_pinned ? 'fill-accent text-accent' : ''}`}
                      />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={async () => {
                        await navigator.clipboard.writeText(htmlToPlainText(m.content));
                        toast.success('Message copied');
                      }}
                      aria-label="Copy message"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-red-400 hover:text-red-400"
                      onClick={async () => {
                        await deleteCommunication(m.id);
                        void qc.invalidateQueries({ queryKey: ['communications', applicationId] });
                        toast.success('Message deleted');
                      }}
                      aria-label="Delete message"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div
                  className="prose prose-sm dark:prose-invert max-w-none text-foreground"
                  dangerouslySetInnerHTML={{ __html: sanitiseHtml(m.content) }}
                />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isCampus ? 'Add TNP Message' : 'Add Communication'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-secondary-foreground">Title *</label>
                <Input
                  placeholder="e.g. Shortlist for Technical Interview"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-secondary-foreground">Type</label>
                <select
                  value={commType}
                  onChange={(e) => setCommType(e.target.value as CommunicationType)}
                  className="flex h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
                >
                  {COMMUNICATION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                placeholder="Sender (e.g. TNP Cell)"
                value={sender}
                onChange={(e) => setSender(e.target.value)}
              />
              <Input
                placeholder="Source (Email / WhatsApp)"
                value={source}
                onChange={(e) => setSource(e.target.value)}
              />
              <Input
                type="datetime-local"
                value={receivedAt}
                onChange={(e) => setReceivedAt(e.target.value)}
              />
            </div>
            <RichTextEditor
              label="Full Message"
              value={content}
              onChange={setContent}
              placeholder="Paste the complete announcement or email here..."
              minHeightClass="min-h-[200px]"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!title.trim() || createMut.isPending}
              onClick={() => createMut.mutate()}
            >
              {createMut.isPending ? 'Saving...' : 'Save Message'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

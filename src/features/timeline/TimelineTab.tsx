import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { History, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/AuthProvider';
import { addManualActivityLog, listActivityLogs } from '@/services/timeline';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/common/EmptyState';

export function TimelineTab({ applicationId }: { applicationId: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [note, setNote] = useState('');

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['timeline', applicationId],
    queryFn: () => listActivityLogs(applicationId),
  });

  const addLog = useMutation({
    mutationFn: (description: string) =>
      addManualActivityLog({
        userId: user!.id,
        applicationId,
        description,
      }),
    onSuccess: () => {
      setNote('');
      void qc.invalidateQueries({ queryKey: ['timeline', applicationId] });
      toast.success('Timeline entry added');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to add timeline entry');
    },
  });

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Add Manual Timeline Entry</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!note.trim() || !user) return;
              addLog.mutate(note);
            }}
            className="flex gap-2"
          >
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Sent follow-up email to university recruiter"
            />
            <Button type="submit" size="sm" disabled={!note.trim() || addLog.isPending}>
              <Plus className="h-4 w-4 mr-1" />
              Add
            </Button>
          </form>
        </CardContent>
      </Card>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading timeline...</p>
      ) : logs.length === 0 ? (
        <EmptyState
          icon={History}
          title="No timeline events yet"
          description="Status updates, round changes, resume submissions, and manual notes appear here."
        />
      ) : (
        <div className="relative space-y-4 pl-5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-border">
          {logs.map((log) => (
            <div key={log.id} className="relative rounded-lg border border-border bg-card p-3.5">
              <span className="absolute -left-[17px] top-4 h-2.5 w-2.5 rounded-full border-2 border-background bg-accent" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono uppercase tracking-wide text-secondary-foreground">
                  {log.event_type.replace(/_/g, ' ')}
                </span>
                <span className="text-xs font-mono text-muted-foreground">
                  {format(new Date(log.created_at), 'dd MMM yyyy, HH:mm')}
                </span>
              </div>
              <p className="mt-1 text-sm text-foreground">{log.description}</p>
              {(log.previous_value || log.new_value) && (
                <p className="mt-1 text-xs text-secondary-foreground">
                  {log.previous_value && <span>{log.previous_value}</span>}
                  {log.previous_value && log.new_value && <span> → </span>}
                  {log.new_value && <span className="font-medium text-foreground">{log.new_value}</span>}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

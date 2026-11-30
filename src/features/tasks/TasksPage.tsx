import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, isToday } from 'date-fns';
import { CheckSquare, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { PRIORITIES, type Priority } from '@/types/domain';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  TASK_CATEGORIES,
  createTask,
  deleteTask,
  listTasks,
  updateTask,
} from '@/services/preparation';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { PageSkeleton } from '@/components/common/Skeletons';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

type TaskView = 'today' | 'upcoming' | 'overdue' | 'all' | 'completed' | 'by_company' | 'by_priority';

export function TasksPage() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const [view, setView] = useState<TaskView>('today');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>('Coding');
  const [priority, setPriority] = useState<Priority>('medium');
  const [dueDate, setDueDate] = useState('');

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks', 'global'],
    queryFn: () => listTasks(),
  });

  const addMut = useMutation({
    mutationFn: () =>
      createTask(user!.id, {
        title,
        category,
        priority,
        due_date: dueDate ? new Date(dueDate).toISOString() : null,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tasks'] });
      setTitle('');
      setDueDate('');
      toast.success('Task added');
    },
  });

  const filtered = useMemo(() => {
    const now = Date.now();
    const active = tasks.filter((t) => t.status !== 'cancelled');

    const list = active.filter((t) => {
      const done = t.status === 'completed';
      const dueTs = t.due_date ? new Date(t.due_date).getTime() : null;
      switch (view) {
        case 'today':
          return !done && t.due_date && isToday(new Date(t.due_date));
        case 'upcoming':
          return !done && dueTs !== null && dueTs >= now;
        case 'overdue':
          return !done && dueTs !== null && dueTs < now && !isToday(new Date(t.due_date!));
        case 'completed':
          return done;
        case 'all':
        case 'by_company':
        case 'by_priority':
          return !done;
      }
    });

    if (view === 'by_company') {
      return [...list].sort((a, b) =>
        (a.application?.company?.name ?? 'General').localeCompare(
          b.application?.company?.name ?? 'General',
        ),
      );
    }
    if (view === 'by_priority') {
      const order: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
      return [...list].sort((a, b) => order[a.priority] - order[b.priority]);
    }
    return list;
  }, [tasks, view]);

  if (isLoading) return <PageSkeleton />;

  const viewTabs: { id: TaskView; label: string }[] = [
    { id: 'today', label: 'Today' },
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'overdue', label: 'Overdue' },
    { id: 'all', label: 'All Active' },
    { id: 'by_company', label: 'By Company' },
    { id: 'by_priority', label: 'By Priority' },
    { id: 'completed', label: 'Completed' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Global Tasks"
        description="All preparation and follow-up tasks across On-Campus and Off-Campus applications."
      />

      <div className="flex flex-wrap gap-1.5">
        {viewTabs.map((t) => (
          <Button
            key={t.id}
            size="sm"
            variant={view === t.id ? 'default' : 'outline'}
            className="h-8 text-xs"
            onClick={() => setView(t.id)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!title.trim() || !user) return;
              addMut.mutate();
            }}
            className="grid gap-2 sm:grid-cols-12"
          >
            <Input
              className="sm:col-span-5"
              placeholder="Add standalone preparation task..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="sm:col-span-2 h-9 rounded-md border border-border bg-background px-2 text-xs"
            >
              {TASK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="sm:col-span-2 h-9 rounded-md border border-border bg-background px-2 text-xs capitalize"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <div className="sm:col-span-3 flex gap-2">
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="text-xs"
              />
              <Button type="submit" size="sm" disabled={!title.trim() || addMut.isPending}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks in this view"
          description="Create tasks here or inside any application's Preparation tab."
        />
      ) : (
        <Card>
          <CardContent className="p-0 divide-y divide-border">
            {filtered.map((t) => {
              const isDone = t.status === 'completed';
              return (
                <div key={t.id} className="flex items-center justify-between gap-3 p-3.5">
                  <div className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={async () => {
                        await updateTask(t.id, {
                          status: isDone ? 'not_started' : 'completed',
                        });
                        void qc.invalidateQueries({ queryKey: ['tasks'] });
                        void qc.invalidateQueries({ queryKey: ['applications'] });
                      }}
                      className="mt-1 rounded border-border"
                    />
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          isDone ? 'line-through text-muted-foreground' : 'text-foreground'
                        }`}
                      >
                        {t.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mt-0.5">
                        {t.application && (
                          <Link
                            to={`/applications/${t.application.id}`}
                            className="text-accent-accessible hover:underline"
                          >
                            {t.application.company?.name} ({t.application.job_title})
                          </Link>
                        )}
                        {t.round?.round_name && <span>• {t.round.round_name}</span>}
                        <span>• {t.category}</span>
                        <span className="capitalize">• {t.priority}</span>
                        {t.due_date && (
                          <span>• Due {format(new Date(t.due_date), 'dd MMM')}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-red-400 hover:text-red-400 shrink-0"
                    onClick={async () => {
                      await deleteTask(t.id);
                      void qc.invalidateQueries({ queryKey: ['tasks'] });
                      toast.success('Task deleted');
                    }}
                    aria-label="Delete task"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

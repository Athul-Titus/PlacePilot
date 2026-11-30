import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { CheckSquare, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PRIORITIES, type Priority } from '@/types/domain';
import { useAuth } from '@/features/auth/AuthProvider';
import { useDebouncedAutosave } from '@/hooks/useDebouncedAutosave';
import { computePreparationSummary } from '@/utils/prepMath';
import { listSelectionRounds } from '@/services/selectionRounds';
import {
  TASK_CATEGORIES,
  createTask,
  deleteTask,
  getPreparationPlan,
  listTasks,
  updateTask,
  upsertPreparationPlan,
} from '@/services/preparation';
import { RichTextEditor } from '@/components/forms/RichTextEditor';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/common/EmptyState';

export function PreparationTab({ applicationId }: { applicationId: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: planRecord } = useQuery({
    queryKey: ['preparation-plan', applicationId],
    queryFn: () => getPreparationPlan(applicationId),
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks', applicationId],
    queryFn: () => listTasks(applicationId),
  });

  const { data: rounds = [] } = useQuery({
    queryKey: ['selection-rounds', applicationId],
    queryFn: () => listSelectionRounds(applicationId),
  });

  const [planContent, setPlanContent] = useState('');
  const [prepNotes, setPrepNotes] = useState('');

  const [taskTitle, setTaskTitle] = useState('');
  const [taskCategory, setTaskCategory] = useState<string>('Technical Concepts');
  const [taskPriority, setTaskPriority] = useState<Priority>('medium');
  const [taskDue, setTaskDue] = useState('');
  const [taskRoundId, setTaskRoundId] = useState('');
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'completed'>('all');

  useEffect(() => {
    if (!planRecord) return;
    setPlanContent(planRecord.plan_content ?? '');
    setPrepNotes(planRecord.preparation_notes ?? '');
  }, [planRecord]);

  const planAutosave = useDebouncedAutosave<string>(async (html) => {
    if (!user) return;
    await upsertPreparationPlan(user.id, applicationId, { plan_content: html });
    void qc.invalidateQueries({ queryKey: ['preparation-plan', applicationId] });
  });

  const notesAutosave = useDebouncedAutosave<string>(async (html) => {
    if (!user) return;
    await upsertPreparationPlan(user.id, applicationId, { preparation_notes: html });
    void qc.invalidateQueries({ queryKey: ['preparation-plan', applicationId] });
  });

  const addTaskMut = useMutation({
    mutationFn: () =>
      createTask(user!.id, {
        application_id: applicationId,
        round_id: taskRoundId || null,
        title: taskTitle,
        category: taskCategory,
        priority: taskPriority,
        due_date: taskDue ? new Date(taskDue).toISOString() : null,
        display_order: tasks.length,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tasks'] });
      void qc.invalidateQueries({ queryKey: ['applications'] });
      setTaskTitle('');
      setTaskDue('');
      toast.success('Preparation task added');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to add task'),
  });

  const summary = useMemo(() => computePreparationSummary(tasks), [tasks]);

  const visibleTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (t.status === 'cancelled') return false;
      if (taskFilter === 'pending') return t.status !== 'completed';
      if (taskFilter === 'completed') return t.status === 'completed';
      return true;
    });
  }, [tasks, taskFilter]);

  return (
    <div className="space-y-5">
      {/* Preparation Overview */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Preparation Overview</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {summary.progressPct === null ? (
            <p className="text-sm text-secondary-foreground">
              No preparation tasks added yet. Add tasks below to track your readiness percentage.
            </p>
          ) : (
            <>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-foreground">
                  {summary.completed} of {summary.totalActive} tasks completed
                </span>
                <span className="font-mono font-semibold text-accent-accessible">
                  {summary.progressPct}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
                <div
                  className="h-full bg-accent transition-all"
                  style={{ width: `${summary.progressPct}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-4 text-xs text-secondary-foreground">
                <span>In Progress: {summary.inProgress}</span>
                <span>Remaining: {summary.remaining}</span>
                {summary.overdue > 0 && (
                  <span className="text-red-400 font-medium">Overdue: {summary.overdue}</span>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Manual Preparation Plan */}
      <RichTextEditor
        label="Preparation Plan (Manual)"
        value={planContent}
        onChange={(html) => {
          setPlanContent(html);
          planAutosave.triggerSave(html);
        }}
        placeholder="Write your day-by-day preparation plan (e.g. Day 1: Python & SQL, Day 2: DSA & Mock Interview)..."
        saveStatus={planAutosave.status}
        lastUpdated={planAutosave.lastSavedAt ?? planRecord?.updated_at}
        minHeightClass="min-h-[200px]"
      />

      {/* Preparation Tasks Checklist */}
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Preparation Tasks</CardTitle>
          <select
            aria-label="Filter tasks"
            value={taskFilter}
            onChange={(e) => setTaskFilter(e.target.value as 'all' | 'pending' | 'completed')}
            className="h-8 rounded-md border border-border bg-background px-2.5 text-xs"
          >
            <option value="all">All Active</option>
            <option value="pending">Remaining</option>
            <option value="completed">Completed</option>
          </select>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!taskTitle.trim() || !user) return;
              addTaskMut.mutate();
            }}
            className="grid gap-2 sm:grid-cols-12"
          >
            <Input
              className="sm:col-span-4"
              placeholder="New task title..."
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
            />
            <select
              value={taskCategory}
              onChange={(e) => setTaskCategory(e.target.value)}
              className="sm:col-span-2 h-9 rounded-md border border-border bg-background px-2 text-xs"
            >
              {TASK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as Priority)}
              className="sm:col-span-2 h-9 rounded-md border border-border bg-background px-2 text-xs capitalize"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              value={taskRoundId}
              onChange={(e) => setTaskRoundId(e.target.value)}
              className="sm:col-span-2 h-9 rounded-md border border-border bg-background px-2 text-xs"
            >
              <option value="">Any Round</option>
              {rounds.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.round_name}
                </option>
              ))}
            </select>
            <div className="sm:col-span-2 flex gap-1.5">
              <Input
                type="date"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
                className="text-xs"
              />
              <Button type="submit" size="icon" disabled={!taskTitle.trim() || addTaskMut.isPending}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </form>

          {visibleTasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="No tasks in this view"
              description="Break down your preparation into concrete tasks and link them to rounds."
            />
          ) : (
            <ul className="divide-y divide-border rounded-md border border-border">
              {visibleTasks.map((t) => {
                const isDone = t.status === 'completed';
                const isOverdue =
                  !isDone && t.due_date && new Date(t.due_date).getTime() < Date.now();
                return (
                  <li key={t.id} className="flex items-center justify-between gap-3 p-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isDone}
                        aria-label={`Mark ${t.title} ${isDone ? 'incomplete' : 'completed'}`}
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
                          <span>{t.category}</span>
                          <span className="capitalize">• {t.priority}</span>
                          {t.round?.round_name && <span>• {t.round.round_name}</span>}
                          {t.due_date && (
                            <span className={isOverdue ? 'text-red-400 font-medium' : undefined}>
                              • Due {format(new Date(t.due_date), 'dd MMM')}
                              {isOverdue ? ' (Overdue)' : ''}
                            </span>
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
                        void qc.invalidateQueries({ queryKey: ['applications'] });
                        toast.success('Task deleted');
                      }}
                      aria-label="Delete task"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Separate Preparation Notes */}
      <RichTextEditor
        label="Preparation Notes & Revision"
        value={prepNotes}
        onChange={(html) => {
          setPrepNotes(html);
          notesAutosave.triggerSave(html);
        }}
        placeholder="Store technical notes, key questions, answers, and difficult topics..."
        saveStatus={notesAutosave.status}
        lastUpdated={notesAutosave.lastSavedAt ?? planRecord?.updated_at}
        minHeightClass="min-h-[200px]"
      />
    </div>
  );
}

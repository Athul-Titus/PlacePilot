import type { TaskStatus } from '@/types/domain';

export interface PrepTaskLike {
  status: TaskStatus;
  archived_at?: string | null;
  due_date?: string | null;
}

export interface PrepSummary {
  totalActive: number;
  completed: number;
  inProgress: number;
  remaining: number;
  overdue: number;
  progressPct: number | null;
}

export function computePreparationSummary(
  tasks: PrepTaskLike[],
  now: Date = new Date(),
): PrepSummary {
  const active = tasks.filter((t) => t.status !== 'cancelled' && !t.archived_at);
  const completed = active.filter((t) => t.status === 'completed').length;
  const inProgress = active.filter((t) => t.status === 'in_progress').length;
  const remaining = active.length - completed;
  const overdue = active.filter(
    (t) =>
      t.status !== 'completed' &&
      Boolean(t.due_date) &&
      new Date(t.due_date!).getTime() < now.getTime(),
  ).length;

  return {
    totalActive: active.length,
    completed,
    inProgress,
    remaining,
    overdue,
    progressPct: active.length > 0 ? Math.round((completed / active.length) * 100) : null,
  };
}

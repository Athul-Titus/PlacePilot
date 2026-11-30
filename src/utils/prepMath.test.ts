import { describe, expect, it } from 'vitest';
import { computePreparationSummary } from './prepMath';

describe('computePreparationSummary', () => {
  it('returns null progressPct when no active tasks exist', () => {
    const res = computePreparationSummary([
      { status: 'cancelled' },
      { status: 'not_started', archived_at: '2026-11-01T00:00:00Z' },
    ]);
    expect(res.totalActive).toBe(0);
    expect(res.progressPct).toBeNull();
  });

  it('computes progress percentage and overdue count accurately', () => {
    const now = new Date('2026-11-30T12:00:00Z');
    const res = computePreparationSummary(
      [
        { status: 'completed', due_date: '2026-11-28T00:00:00Z' },
        { status: 'in_progress', due_date: '2026-11-29T00:00:00Z' }, // overdue
        { status: 'not_started', due_date: '2026-12-05T00:00:00Z' },
        { status: 'cancelled', due_date: '2026-11-20T00:00:00Z' }, // ignored
      ],
      now,
    );
    expect(res.totalActive).toBe(3);
    expect(res.completed).toBe(1);
    expect(res.inProgress).toBe(1);
    expect(res.remaining).toBe(2);
    expect(res.overdue).toBe(1);
    expect(res.progressPct).toBe(33);
  });
});

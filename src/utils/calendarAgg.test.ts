import { describe, expect, it } from 'vitest';
import { differenceInCalendarDays } from 'date-fns';

describe('calendar & reminder date calculations', () => {
  it('computes remaining calendar days accurately', () => {
    const today = new Date('2026-11-30T09:00:00Z');
    const inThreeDays = new Date('2026-12-03T15:00:00Z');
    const yesterday = new Date('2026-11-29T10:00:00Z');

    expect(differenceInCalendarDays(inThreeDays, today)).toBe(3);
    expect(differenceInCalendarDays(yesterday, today)).toBe(-1);
  });
});

import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebouncedAutosave } from './useDebouncedAutosave';

describe('useDebouncedAutosave', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('debounces rapid edits and saves only the latest value', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useDebouncedAutosave<string>(onSave, 500));

    act(() => {
      result.current.triggerSave('draft 1');
      result.current.triggerSave('draft 2');
      result.current.triggerSave('draft 3');
    });

    expect(result.current.status).toBe('saving');
    expect(onSave).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith('draft 3');
    expect(result.current.status).toBe('saved');
  });
});

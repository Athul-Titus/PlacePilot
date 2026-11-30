import { useCallback, useEffect, useRef, useState } from 'react';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export function useDebouncedAutosave<T>(
  onSave: (value: T) => Promise<void>,
  delayMs = 1200,
) {
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seqRef = useRef(0);
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  const triggerSave = useCallback(
    (value: T) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      const currentSeq = ++seqRef.current;
      setStatus('saving');

      timerRef.current = setTimeout(async () => {
        try {
          await onSaveRef.current(value);
          // Only mark saved if no newer edit has been queued
          if (seqRef.current === currentSeq) {
            setStatus('saved');
            setLastSavedAt(new Date().toISOString());
          }
        } catch {
          if (seqRef.current === currentSeq) {
            setStatus('error');
          }
        }
      }, delayMs);
    },
    [delayMs],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return { status, lastSavedAt, triggerSave, setStatus };
}

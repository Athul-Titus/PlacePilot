import { differenceInCalendarDays, format } from 'date-fns';
import { supabase } from '@/lib/supabase';
import type { UnifiedCalendarEvent } from './calendar';

export interface ReminderRecord {
  id: string;
  user_id: string;
  application_id: string | null;
  source_type: string;
  source_id: string;
  reminder_type: string;
  title: string;
  description: string | null;
  scheduled_at: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export async function listReminders(): Promise<ReminderRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('reminders')
    .select('*')
    .order('scheduled_at', { ascending: true })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as ReminderRecord[];
}

export async function syncUpcomingReminders(
  userId: string,
  events: UnifiedCalendarEvent[],
  windowDays = 7,
): Promise<void> {
  if (!supabase || events.length === 0) return;
  const now = new Date();

  const candidates = events.filter((ev) => {
    const days = differenceInCalendarDays(new Date(ev.start), now);
    return days >= -1 && days <= windowDays;
  });

  if (candidates.length === 0) return;

  const rows = candidates.map((ev) => ({
    user_id: userId,
    application_id: ev.applicationId ?? null,
    source_type: ev.category,
    source_id: ev.sourceId,
    reminder_type: 'upcoming',
    title: ev.title,
    description: `Scheduled for ${format(new Date(ev.start), 'dd MMM yyyy')}`,
    scheduled_at: new Date(ev.start).toISOString(),
  }));

  await supabase
    .from('reminders')
    .upsert(rows, {
      onConflict: 'user_id,source_type,source_id,reminder_type,scheduled_at',
      ignoreDuplicates: true,
    });
}

export async function markReminderRead(id: string): Promise<void> {
  if (!supabase) return;
  await supabase
    .from('reminders')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('id', id);
}

export async function markAllRemindersRead(userId: string): Promise<void> {
  if (!supabase) return;
  await supabase
    .from('reminders')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('user_id', userId)
    .eq('is_read', false);
}

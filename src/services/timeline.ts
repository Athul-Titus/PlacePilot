import { supabase } from '@/lib/supabase';
import type { ActivityLog } from '@/types/models';

export async function listActivityLogs(applicationId: string): Promise<ActivityLog[]> {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('activity_logs')
    .select('*')
    .eq('application_id', applicationId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as ActivityLog[];
}

export async function addManualActivityLog(params: {
  userId: string;
  applicationId: string;
  eventType?: string;
  description: string;
}): Promise<ActivityLog> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('activity_logs')
    .insert({
      user_id: params.userId,
      application_id: params.applicationId,
      event_type: params.eventType ?? 'manual_note',
      description: params.description.trim(),
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as ActivityLog;
}

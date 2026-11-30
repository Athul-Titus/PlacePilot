import { supabase } from '@/lib/supabase';
import type { RoundStatus } from '@/types/domain';

export interface SelectionRound {
  id: string;
  user_id: string;
  application_id: string;
  round_name: string;
  description: string | null;
  display_order: number;
  scheduled_at: string | null;
  timezone: string;
  duration_minutes: number | null;
  venue: string | null;
  meeting_url: string | null;
  instructions: string | null;
  eligibility: string | null;
  preparation_topics: string | null;
  notes: string | null;
  status: RoundStatus;
  result: string | null;
  questions_asked: string | null;
  personal_experience: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export async function listSelectionRounds(applicationId: string): Promise<SelectionRound[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('selection_rounds')
    .select('*')
    .eq('application_id', applicationId)
    .order('display_order', { ascending: true });
  if (error) throw error;
  return (data ?? []) as SelectionRound[];
}

export async function createSelectionRound(
  userId: string,
  applicationId: string,
  input: Partial<SelectionRound> & { round_name: string; display_order: number },
): Promise<SelectionRound> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('selection_rounds')
    .insert({
      user_id: userId,
      application_id: applicationId,
      round_name: input.round_name.trim(),
      description: input.description?.trim() || null,
      display_order: input.display_order,
      scheduled_at: input.scheduled_at || null,
      timezone: input.timezone || 'Asia/Kolkata',
      duration_minutes: input.duration_minutes ?? null,
      venue: input.venue?.trim() || null,
      meeting_url: input.meeting_url?.trim() || null,
      instructions: input.instructions?.trim() || null,
      eligibility: input.eligibility?.trim() || null,
      preparation_topics: input.preparation_topics?.trim() || null,
      notes: input.notes?.trim() || null,
      status: input.status ?? 'Pending',
    })
    .select('*')
    .single();
  if (error) throw error;

  await supabase.from('activity_logs').insert({
    user_id: userId,
    application_id: applicationId,
    event_type: 'round_added',
    description: `Added selection round: ${input.round_name.trim()}`,
    new_value: input.status ?? 'Pending',
  });

  return data as SelectionRound;
}

export async function updateSelectionRound(
  id: string,
  userId: string,
  applicationId: string,
  updates: Partial<SelectionRound>,
  prevStatus?: RoundStatus,
): Promise<SelectionRound> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('selection_rounds')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;

  if (updates.status && prevStatus && updates.status !== prevStatus) {
    await supabase.from('activity_logs').insert({
      user_id: userId,
      application_id: applicationId,
      event_type: 'round_status_changed',
      description: `Round "${(data as SelectionRound).round_name}" changed from ${prevStatus} to ${updates.status}`,
      previous_value: prevStatus,
      new_value: updates.status,
    });
  }

  return data as SelectionRound;
}

export async function deleteSelectionRound(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('selection_rounds').delete().eq('id', id);
  if (error) throw error;
}

export async function reorderSelectionRounds(orderedIds: string[]): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  await Promise.all(
    orderedIds.map((id, idx) =>
      supabase!.from('selection_rounds').update({ display_order: idx }).eq('id', id),
    ),
  );
}

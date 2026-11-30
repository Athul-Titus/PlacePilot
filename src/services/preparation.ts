import { supabase } from '@/lib/supabase';
import { sanitiseHtml } from '@/lib/sanitize';
import type { Priority, TaskStatus } from '@/types/domain';

export const TASK_CATEGORIES = [
  'Aptitude',
  'Coding',
  'Data Structures',
  'Python',
  'SQL',
  'Technical Concepts',
  'Project Preparation',
  'Company Research',
  'Communication Skills',
  'HR Preparation',
  'Mock Interview',
  'Other',
] as const;

export interface PreparationPlanRecord {
  id: string;
  user_id: string;
  application_id: string;
  plan_content: string;
  preparation_notes: string;
  created_at: string;
  updated_at: string;
}

export interface TaskRecord {
  id: string;
  user_id: string;
  application_id: string | null;
  round_id: string | null;
  title: string;
  description: string | null;
  category: string;
  priority: Priority;
  status: TaskStatus;
  start_date: string | null;
  due_date: string | null;
  estimated_minutes: number | null;
  notes: string | null;
  display_order: number;
  completed_at: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  application?: { id: string; job_title: string; company?: { name: string } | null } | null;
  round?: { id: string; round_name: string } | null;
}

export async function getPreparationPlan(
  applicationId: string,
): Promise<PreparationPlanRecord | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('preparation_plans')
    .select('*')
    .eq('application_id', applicationId)
    .maybeSingle();
  if (error) throw error;
  return (data as PreparationPlanRecord) ?? null;
}

export async function upsertPreparationPlan(
  userId: string,
  applicationId: string,
  updates: { plan_content?: string; preparation_notes?: string },
): Promise<PreparationPlanRecord> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const payload = {
    user_id: userId,
    application_id: applicationId,
    ...(updates.plan_content !== undefined
      ? { plan_content: sanitiseHtml(updates.plan_content) }
      : {}),
    ...(updates.preparation_notes !== undefined
      ? { preparation_notes: sanitiseHtml(updates.preparation_notes) }
      : {}),
  };
  const { data, error } = await supabase
    .from('preparation_plans')
    .upsert(payload, { onConflict: 'application_id' })
    .select('*')
    .single();
  if (error) throw error;
  return data as PreparationPlanRecord;
}

export async function listTasks(applicationId?: string): Promise<TaskRecord[]> {
  if (!supabase) return [];
  let query = supabase
    .from('tasks')
    .select(
      '*, application:applications(id, job_title, company:companies(name)), round:selection_rounds(id, round_name)',
    )
    .is('archived_at', null)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (applicationId) {
    query = query.eq('application_id', applicationId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as TaskRecord[];
}

export async function createTask(
  userId: string,
  input: {
    application_id?: string | null;
    round_id?: string | null;
    title: string;
    description?: string;
    category?: string;
    priority?: Priority;
    due_date?: string | null;
    estimated_minutes?: number | null;
    display_order?: number;
  },
): Promise<TaskRecord> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: userId,
      application_id: input.application_id ?? null,
      round_id: input.round_id ?? null,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      category: input.category?.trim() || 'Other',
      priority: input.priority ?? 'medium',
      status: 'not_started',
      due_date: input.due_date || null,
      estimated_minutes: input.estimated_minutes ?? null,
      display_order: input.display_order ?? 0,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as TaskRecord;
}

export async function updateTask(id: string, updates: Partial<TaskRecord>): Promise<TaskRecord> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const payload: Partial<TaskRecord> = { ...updates };
  if (updates.status === 'completed' && !updates.completed_at) {
    payload.completed_at = new Date().toISOString();
  } else if (updates.status && updates.status !== 'completed') {
    payload.completed_at = null;
  }

  const { data, error } = await supabase
    .from('tasks')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data as TaskRecord;
}

export async function deleteTask(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('tasks').delete().eq('id', id);
  if (error) throw error;
}

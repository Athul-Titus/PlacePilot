import { supabase } from '@/lib/supabase';
import { sanitiseHtml } from '@/lib/sanitize';

export interface JobDescriptionRecord {
  id: string;
  user_id: string;
  application_id: string;
  full_description: string;
  required_skills: string | null;
  preferred_skills: string | null;
  responsibilities: string | null;
  qualifications: string | null;
  eligibility: string | null;
  experience_requirement: string | null;
  graduation_batch: string | null;
  created_at: string;
  updated_at: string;
}

export async function getJobDescription(
  applicationId: string,
): Promise<JobDescriptionRecord | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('job_descriptions')
    .select('*')
    .eq('application_id', applicationId)
    .maybeSingle();

  if (error) throw error;
  return (data as JobDescriptionRecord) ?? null;
}

export async function upsertJobDescription(
  userId: string,
  applicationId: string,
  updates: Partial<Omit<JobDescriptionRecord, 'id' | 'user_id' | 'application_id' | 'created_at' | 'updated_at'>>,
): Promise<JobDescriptionRecord> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const payload = {
    user_id: userId,
    application_id: applicationId,
    ...updates,
    ...(updates.full_description !== undefined
      ? { full_description: sanitiseHtml(updates.full_description) }
      : {}),
  };

  const { data, error } = await supabase
    .from('job_descriptions')
    .upsert(payload, { onConflict: 'application_id' })
    .select('*')
    .single();

  if (error) throw error;
  return data as JobDescriptionRecord;
}

import { supabase } from '@/lib/supabase';

export const DIFFICULTY_LEVELS = ['Easy', 'Medium', 'Hard', 'Very Hard'] as const;
export type DifficultyLevel = (typeof DIFFICULTY_LEVELS)[number];

export interface InterviewExperienceRecord {
  id: string;
  user_id: string;
  application_id: string;
  round_id: string | null;
  interview_date: string | null;
  interview_type: string | null;
  duration_minutes: number | null;
  difficulty: DifficultyLevel | null;
  questions_asked: string | null;
  answers_given: string | null;
  unanswered_questions: string | null;
  coding_questions: string | null;
  technical_concepts: string | null;
  strengths: string | null;
  weaknesses: string | null;
  improvement_notes: string | null;
  feedback: string | null;
  rating: number | null;
  additional_notes: string | null;
  created_at: string;
  updated_at: string;
}

export async function listInterviewExperiences(
  applicationId: string,
): Promise<InterviewExperienceRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('interview_experiences')
    .select('*')
    .eq('application_id', applicationId)
    .order('interview_date', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as InterviewExperienceRecord[];
}

export async function createInterviewExperience(
  userId: string,
  applicationId: string,
  input: Partial<InterviewExperienceRecord>,
): Promise<InterviewExperienceRecord> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('interview_experiences')
    .insert({
      user_id: userId,
      application_id: applicationId,
      ...input,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as InterviewExperienceRecord;
}

export async function deleteInterviewExperience(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('interview_experiences').delete().eq('id', id);
  if (error) throw error;
}

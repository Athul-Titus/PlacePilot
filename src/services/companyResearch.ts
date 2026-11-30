import { supabase } from '@/lib/supabase';
import { sanitiseHtml } from '@/lib/sanitize';

export interface ResearchLink {
  label: string;
  url: string;
}

export interface CompanyResearchRecord {
  id: string;
  user_id: string;
  application_id: string;
  research_content: string;
  products_services: string | null;
  company_culture: string | null;
  company_values: string | null;
  competitors: string | null;
  recent_developments: string | null;
  reasons_for_applying: string | null;
  interviewer_questions: string | null;
  research_links: ResearchLink[];
  created_at: string;
  updated_at: string;
}

export async function getCompanyResearch(
  applicationId: string,
): Promise<CompanyResearchRecord | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('company_research')
    .select('*')
    .eq('application_id', applicationId)
    .maybeSingle();

  if (error) throw error;
  return (data as CompanyResearchRecord) ?? null;
}

export async function upsertCompanyResearch(
  userId: string,
  applicationId: string,
  updates: Partial<
    Omit<CompanyResearchRecord, 'id' | 'user_id' | 'application_id' | 'created_at' | 'updated_at'>
  >,
): Promise<CompanyResearchRecord> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const payload = {
    user_id: userId,
    application_id: applicationId,
    ...updates,
    ...(updates.research_content !== undefined
      ? { research_content: sanitiseHtml(updates.research_content) }
      : {}),
  };

  const { data, error } = await supabase
    .from('company_research')
    .upsert(payload, { onConflict: 'application_id' })
    .select('*')
    .single();

  if (error) throw error;
  return data as CompanyResearchRecord;
}

import { supabase } from '@/lib/supabase';
import { sanitiseHtml } from '@/lib/sanitize';

export const COMMUNICATION_TYPES = [
  'TNP Announcement',
  'Registration Notice',
  'Shortlist Announcement',
  'Assessment Invitation',
  'Interview Invitation',
  'Result Announcement',
  'Recruiter Email',
  'WhatsApp Message',
  'General Communication',
] as const;

export type CommunicationType = (typeof COMMUNICATION_TYPES)[number];

export interface CommunicationRecord {
  id: string;
  user_id: string;
  application_id: string;
  title: string;
  communication_type: CommunicationType;
  sender: string | null;
  received_at: string;
  source: string | null;
  content: string;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
}

export async function listCommunications(applicationId: string): Promise<CommunicationRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('communications')
    .select('*')
    .eq('application_id', applicationId)
    .order('is_pinned', { ascending: false })
    .order('received_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as CommunicationRecord[];
}

export async function createCommunication(
  userId: string,
  applicationId: string,
  input: {
    title: string;
    communication_type: CommunicationType;
    sender?: string;
    received_at?: string;
    source?: string;
    content: string;
    is_pinned?: boolean;
  },
): Promise<CommunicationRecord> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('communications')
    .insert({
      user_id: userId,
      application_id: applicationId,
      title: input.title.trim(),
      communication_type: input.communication_type,
      sender: input.sender?.trim() || null,
      received_at: input.received_at || new Date().toISOString(),
      source: input.source?.trim() || null,
      content: sanitiseHtml(input.content),
      is_pinned: Boolean(input.is_pinned),
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as CommunicationRecord;
}

export async function updateCommunication(
  id: string,
  updates: Partial<CommunicationRecord>,
): Promise<CommunicationRecord> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const payload = {
    ...updates,
    ...(updates.content !== undefined ? { content: sanitiseHtml(updates.content) } : {}),
  };
  const { data, error } = await supabase
    .from('communications')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data as CommunicationRecord;
}

export async function deleteCommunication(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('communications').delete().eq('id', id);
  if (error) throw error;
}

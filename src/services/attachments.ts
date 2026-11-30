import { supabase } from '@/lib/supabase';

export interface AttachmentRecord {
  id: string;
  user_id: string;
  application_id: string;
  job_description_id: string | null;
  communication_id: string | null;
  round_id: string | null;
  file_name: string;
  storage_path: string;
  mime_type: string;
  file_size: number;
  created_at: string;
}

const ALLOWED_ATTACHMENT_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

const MAX_SIZE_BYTES = 15 * 1024 * 1024;

function sanitiseFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export async function listAttachments(params: {
  applicationId: string;
  jobDescriptionId?: string;
  communicationId?: string;
  roundId?: string;
}): Promise<AttachmentRecord[]> {
  if (!supabase) return [];

  let query = supabase
    .from('attachments')
    .select('*')
    .eq('application_id', params.applicationId)
    .order('created_at', { ascending: false });

  if (params.jobDescriptionId) query = query.eq('job_description_id', params.jobDescriptionId);
  if (params.communicationId) query = query.eq('communication_id', params.communicationId);
  if (params.roundId) query = query.eq('round_id', params.roundId);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as AttachmentRecord[];
}

export async function uploadAttachment(params: {
  userId: string;
  applicationId: string;
  file: File;
  jobDescriptionId?: string;
  communicationId?: string;
  roundId?: string;
}): Promise<AttachmentRecord> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!ALLOWED_ATTACHMENT_TYPES.has(params.file.type)) {
    throw new Error('Only PDF, DOCX, PNG, JPG, and WEBP files are allowed.');
  }
  if (params.file.size > MAX_SIZE_BYTES) {
    throw new Error('File exceeds the 15 MB limit.');
  }

  const safeName = sanitiseFileName(params.file.name);
  const storagePath = `${params.userId}/${params.applicationId}/${crypto.randomUUID()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from('attachments')
    .upload(storagePath, params.file, { contentType: params.file.type, upsert: false });

  if (uploadError) throw uploadError;

  const { data, error: dbError } = await supabase
    .from('attachments')
    .insert({
      user_id: params.userId,
      application_id: params.applicationId,
      job_description_id: params.jobDescriptionId ?? null,
      communication_id: params.communicationId ?? null,
      round_id: params.roundId ?? null,
      file_name: params.file.name,
      storage_path: storagePath,
      mime_type: params.file.type,
      file_size: params.file.size,
    })
    .select('*')
    .single();

  if (dbError) {
    await supabase.storage.from('attachments').remove([storagePath]);
    throw dbError;
  }

  return data as AttachmentRecord;
}

export async function getAttachmentSignedUrl(
  storagePath: string,
  bucket: 'attachments' | 'resumes' | 'resources' = 'attachments',
): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(storagePath, 300);
  if (error || !data?.signedUrl) throw error ?? new Error('Failed to generate signed URL.');
  return data.signedUrl;
}

export async function deleteAttachment(attachment: AttachmentRecord): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error: dbError } = await supabase.from('attachments').delete().eq('id', attachment.id);
  if (dbError) throw dbError;
  await supabase.storage.from('attachments').remove([attachment.storage_path]);
}

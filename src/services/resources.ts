import { supabase } from '@/lib/supabase';

export const RESOURCE_TYPES = [
  'Website link',
  'PDF',
  'DOCX',
  'Image',
  'Notes',
  'Video link',
  'Practice questions',
  'Previous placement papers',
  'Other',
] as const;

export type ResourceType = (typeof RESOURCE_TYPES)[number];

export interface ResourceRecord {
  id: string;
  user_id: string;
  application_id: string;
  title: string;
  resource_type: ResourceType;
  category: string | null;
  description: string | null;
  url: string | null;
  attachment_id: string | null;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
  attachment?: {
    id: string;
    file_name: string;
    storage_path: string;
    mime_type: string;
    file_size: number;
  } | null;
}

export async function listResources(applicationId: string): Promise<ResourceRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('resources')
    .select('*, attachment:attachments(id, file_name, storage_path, mime_type, file_size)')
    .eq('application_id', applicationId)
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as ResourceRecord[];
}

export async function createResource(params: {
  userId: string;
  applicationId: string;
  title: string;
  resource_type: ResourceType;
  category?: string;
  description?: string;
  url?: string;
  file?: File | null;
}): Promise<ResourceRecord> {
  if (!supabase) throw new Error('Supabase is not configured.');

  let attachmentId: string | null = null;
  if (params.file) {
    const safeName = params.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${params.userId}/${params.applicationId}/${crypto.randomUUID()}-${safeName}`;
    const { error: upErr } = await supabase.storage
      .from('resources')
      .upload(storagePath, params.file, { contentType: params.file.type, upsert: false });
    if (upErr) throw upErr;

    const { data: att, error: attErr } = await supabase
      .from('attachments')
      .insert({
        user_id: params.userId,
        application_id: params.applicationId,
        file_name: params.file.name,
        storage_path: storagePath,
        mime_type: params.file.type || 'application/octet-stream',
        file_size: params.file.size,
      })
      .select('id')
      .single();
    if (attErr) throw attErr;
    attachmentId = att.id as string;
  }

  const { data, error } = await supabase
    .from('resources')
    .insert({
      user_id: params.userId,
      application_id: params.applicationId,
      title: params.title.trim(),
      resource_type: params.resource_type,
      category: params.category?.trim() || null,
      description: params.description?.trim() || null,
      url: params.url?.trim() || null,
      attachment_id: attachmentId,
    })
    .select('*, attachment:attachments(id, file_name, storage_path, mime_type, file_size)')
    .single();
  if (error) throw error;
  return data as ResourceRecord;
}

export async function togglePinResource(id: string, isPinned: boolean): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('resources').update({ is_pinned: isPinned }).eq('id', id);
  if (error) throw error;
}

export async function deleteResource(res: ResourceRecord): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('resources').delete().eq('id', res.id);
  if (error) throw error;
  if (res.attachment) {
    await supabase.storage.from('resources').remove([res.attachment.storage_path]);
    await supabase.from('attachments').delete().eq('id', res.attachment.id);
  }
}

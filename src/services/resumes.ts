import { supabase } from '@/lib/supabase';
import type { ApplicationStatus } from '@/types/domain';

export const RESUME_CATEGORIES = [
  'Master Resume',
  'AI Engineer',
  'Machine Learning Engineer',
  'Software Engineer',
  'Python Developer',
  'Data Scientist',
  'Data Analyst',
  'Company Specific',
  'Other',
] as const;

export interface ResumeCollection {
  id: string;
  user_id: string;
  title: string;
  category: string;
  target_role: string | null;
  description: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  versions?: ResumeVersion[];
}

export interface ResumeVersion {
  id: string;
  user_id: string;
  resume_id: string;
  version_label: string;
  file_name: string;
  storage_path: string;
  mime_type: string;
  file_size: number;
  description: string | null;
  created_at: string;
  archived_at: string | null;
}

export interface ApplicationResumeLink {
  id: string;
  user_id: string;
  application_id: string;
  resume_version_id: string;
  purpose: 'submitted' | 'interview' | 'reference';
  is_submitted: boolean;
  submitted_at: string | null;
  notes: string | null;
  created_at: string;
  resume_version?: ResumeVersion & {
    resume?: Pick<ResumeCollection, 'id' | 'title' | 'category'>;
  };
  application?: {
    id: string;
    job_title: string;
    status: ApplicationStatus;
    deleted_at: string | null;
    company?: { name: string } | null;
  };
}

const ALLOWED_RESUME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
const MAX_RESUME_BYTES = 10 * 1024 * 1024;

function sanitiseFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export async function listResumes(includeArchived = false): Promise<ResumeCollection[]> {
  if (!supabase) return [];
  let query = supabase
    .from('resumes')
    .select('*, versions:resume_versions(*)')
    .order('updated_at', { ascending: false });

  if (!includeArchived) {
    query = query.is('archived_at', null);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as ResumeCollection[];
}

export async function listAllResumeVersions(): Promise<
  (ResumeVersion & { resume?: Pick<ResumeCollection, 'id' | 'title' | 'category'> })[]
> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('resume_versions')
    .select('*, resume:resumes(id, title, category)')
    .is('archived_at', null)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as (ResumeVersion & {
    resume?: Pick<ResumeCollection, 'id' | 'title' | 'category'>;
  })[];
}

export async function createResumeWithVersion(params: {
  userId: string;
  title: string;
  category: string;
  targetRole?: string;
  description?: string;
  versionLabel: string;
  file: File;
}): Promise<{ resume: ResumeCollection; version: ResumeVersion }> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data: resume, error: rErr } = await supabase
    .from('resumes')
    .insert({
      user_id: params.userId,
      title: params.title.trim(),
      category: params.category.trim() || 'Other',
      target_role: params.targetRole?.trim() || null,
      description: params.description?.trim() || null,
    })
    .select('*')
    .single();

  if (rErr) throw rErr;

  const version = await uploadResumeVersion({
    userId: params.userId,
    resumeId: (resume as ResumeCollection).id,
    versionLabel: params.versionLabel,
    description: params.description,
    file: params.file,
  });

  return { resume: resume as ResumeCollection, version };
}

export async function uploadResumeVersion(params: {
  userId: string;
  resumeId: string;
  versionLabel: string;
  description?: string;
  file: File;
}): Promise<ResumeVersion> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!ALLOWED_RESUME_TYPES.has(params.file.type)) {
    throw new Error('Only PDF and DOCX files are allowed for resumes.');
  }
  if (params.file.size > MAX_RESUME_BYTES) {
    throw new Error('Resume file exceeds the 10 MB limit.');
  }

  const safeName = sanitiseFileName(params.file.name);
  const storagePath = `${params.userId}/${params.resumeId}/${crypto.randomUUID()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from('resumes')
    .upload(storagePath, params.file, { contentType: params.file.type, upsert: false });

  if (uploadError) throw uploadError;

  const { data, error: dbError } = await supabase
    .from('resume_versions')
    .insert({
      user_id: params.userId,
      resume_id: params.resumeId,
      version_label: params.versionLabel.trim() || 'v1',
      file_name: params.file.name,
      storage_path: storagePath,
      mime_type: params.file.type,
      file_size: params.file.size,
      description: params.description?.trim() || null,
    })
    .select('*')
    .single();

  if (dbError) {
    await supabase.storage.from('resumes').remove([storagePath]);
    throw dbError;
  }

  return data as ResumeVersion;
}

export async function getDefaultResumeVersionId(userId: string): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('user_settings')
    .select('default_resume_version_id')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) return null;
  return (data?.default_resume_version_id as string | null) ?? null;
}

export async function setDefaultResumeVersionId(
  userId: string,
  versionId: string | null,
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('user_settings')
    .upsert({ user_id: userId, default_resume_version_id: versionId }, { onConflict: 'user_id' });
  if (error) throw error;
}

export async function renameResume(resumeId: string, title: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('resumes')
    .update({ title: title.trim() })
    .eq('id', resumeId);
  if (error) throw error;
}

export async function archiveResume(resumeId: string, restore = false): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('resumes')
    .update({ archived_at: restore ? null : new Date().toISOString() })
    .eq('id', resumeId);
  if (error) throw error;
}

export async function deleteResumeVersion(version: ResumeVersion): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { count } = await supabase
    .from('application_resumes')
    .select('id', { count: 'exact', head: true })
    .eq('resume_version_id', version.id);

  if ((count ?? 0) > 0) {
    throw new Error(
      'Cannot delete this resume version because it is referenced by submitted applications.',
    );
  }

  const { error } = await supabase.from('resume_versions').delete().eq('id', version.id);
  if (error) throw error;
  await supabase.storage.from('resumes').remove([version.storage_path]);
}

export async function getResumeSignedUrl(storagePath: string): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.storage.from('resumes').createSignedUrl(storagePath, 300);
  if (error || !data?.signedUrl) throw error ?? new Error('Failed to generate signed URL.');
  return data.signedUrl;
}

export async function listApplicationResumes(
  applicationId: string,
): Promise<ApplicationResumeLink[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('application_resumes')
    .select('*, resume_version:resume_versions(*, resume:resumes(id, title, category))')
    .eq('application_id', applicationId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as ApplicationResumeLink[];
}

export async function listAllApplicationResumeLinks(): Promise<ApplicationResumeLink[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('application_resumes')
    .select(
      '*, application:applications(id, job_title, status, deleted_at, company:companies(name))',
    )
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as ApplicationResumeLink[];
}

export async function linkResumeToApplication(params: {
  userId: string;
  applicationId: string;
  resumeVersionId: string;
  purpose: 'submitted' | 'interview' | 'reference';
  isSubmitted: boolean;
  submittedAt?: string;
  notes?: string;
}): Promise<ApplicationResumeLink> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('application_resumes')
    .insert({
      user_id: params.userId,
      application_id: params.applicationId,
      resume_version_id: params.resumeVersionId,
      purpose: params.purpose,
      is_submitted: params.isSubmitted,
      submitted_at: params.isSubmitted
        ? params.submittedAt || new Date().toISOString()
        : null,
      notes: params.notes?.trim() || null,
    })
    .select('*, resume_version:resume_versions(*, resume:resumes(id, title, category))')
    .single();
  if (error) throw error;

  await supabase.from('activity_logs').insert({
    user_id: params.userId,
    application_id: params.applicationId,
    event_type: params.isSubmitted ? 'resume_submitted' : 'resume_linked',
    description: params.isSubmitted
      ? 'Submitted resume version recorded'
      : `Linked resume (${params.purpose})`,
  });

  return data as ApplicationResumeLink;
}

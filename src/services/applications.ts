import { supabase } from '@/lib/supabase';
import type { ApplicationStatus, CampusType, Priority, WorkMode } from '@/types/domain';
import type { Application, ApplicationWithRelations } from '@/types/models';
import { normaliseJobUrl } from '@/utils/normalise';
import { findOrCreateCompany } from './companies';

export interface ListApplicationsParams {
  campusType?: CampusType;
  includeArchived?: boolean;
  onlyArchived?: boolean;
  onlyDeleted?: boolean;
}

export interface CreateApplicationInput {
  userId: string;
  companyName: string;
  jobTitle: string;
  campusType: CampusType;
  jobUrl?: string;
  jobId?: string;
  appliedDate?: string;
  status?: ApplicationStatus;
  priority?: Priority;
  applicationSource?: string;
  employmentType?: string;
  location?: string;
  workMode?: WorkMode | null;
  salaryText?: string;
  stipendText?: string;
  registrationDate?: string;
  registrationDeadline?: string;
  placementDriveDate?: string;
  eligibility?: string;
  registrationUrl?: string;
  coordinatorInfo?: string;
  fullDescription?: string;
  tnpNotice?: string;
  resumeVersionId?: string | null;
}

const APPLICATION_SELECT = `
  *,
  company:companies(id, name, normalised_name, website, industry, headquarters),
  selection_rounds(id, round_name, status, scheduled_at, display_order),
  tasks(id, status, archived_at)
`;

export async function listApplications(
  params: ListApplicationsParams = {},
): Promise<ApplicationWithRelations[]> {
  if (!supabase) return [];

  let query = supabase
    .from('applications')
    .select(APPLICATION_SELECT)
    .order('updated_at', { ascending: false });

  if (params.onlyDeleted) {
    query = query.not('deleted_at', 'is', null);
  } else {
    query = query.is('deleted_at', null);
  }

  if (params.onlyArchived) {
    query = query.not('archived_at', 'is', null);
  } else if (!params.includeArchived && !params.onlyDeleted) {
    query = query.is('archived_at', null);
  }

  if (params.campusType) {
    query = query.eq('campus_type', params.campusType);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as ApplicationWithRelations[];
}

export async function getApplicationById(id: string): Promise<ApplicationWithRelations | null> {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('applications')
    .select(APPLICATION_SELECT)
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return (data as ApplicationWithRelations) ?? null;
}

export async function createApplication(
  input: CreateApplicationInput,
): Promise<ApplicationWithRelations> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const company = await findOrCreateCompany(input.userId, input.companyName);
  const rawUrl = input.jobUrl?.trim() || input.registrationUrl?.trim() || null;
  const normalisedUrl = normaliseJobUrl(rawUrl);

  const { data: app, error: appError } = await supabase
    .from('applications')
    .insert({
      user_id: input.userId,
      company_id: company.id,
      campus_type: input.campusType,
      job_title: input.jobTitle.trim(),
      job_id: input.jobId?.trim() || null,
      job_url: rawUrl,
      normalised_job_url: normalisedUrl,
      application_source: input.applicationSource?.trim() || null,
      employment_type: input.employmentType?.trim() || null,
      location: input.location?.trim() || null,
      work_mode: input.workMode ?? null,
      salary_text: input.salaryText?.trim() || null,
      stipend_text: input.stipendText?.trim() || null,
      applied_date: input.appliedDate || new Date().toISOString().slice(0, 10),
      registration_date: input.registrationDate || null,
      registration_deadline: input.registrationDeadline || null,
      placement_drive_date: input.placementDriveDate || null,
      status: input.status ?? 'Applied',
      priority: input.priority ?? 'medium',
      recruiter_contact: input.coordinatorInfo?.trim() || null,
    })
    .select('*')
    .single();

  if (appError) throw appError;

  const createdApp = app as Application;

  // Create primary job_descriptions record
  const { error: jdError } = await supabase.from('job_descriptions').insert({
    user_id: input.userId,
    application_id: createdApp.id,
    full_description: input.fullDescription?.trim() ?? '',
    eligibility: input.eligibility?.trim() || null,
  });
  if (jdError) throw jdError;

  // Link submitted resume if provided
  if (input.resumeVersionId) {
    const { error: resError } = await supabase.from('application_resumes').insert({
      user_id: input.userId,
      application_id: createdApp.id,
      resume_version_id: input.resumeVersionId,
      purpose: 'submitted',
      is_submitted: true,
      submitted_at: new Date().toISOString(),
    });
    if (resError) throw resError;
  }

  // Save TNP notice message if provided
  if (input.tnpNotice?.trim()) {
    const escaped = input.tnpNotice
      .trim()
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br />');
    await supabase.from('communications').insert({
      user_id: input.userId,
      application_id: createdApp.id,
      title: `TNP Notice — ${company.name}`,
      communication_type: 'TNP Announcement',
      sender: 'College TNP Cell',
      source: 'TNP Notice',
      content: `<p>${escaped}</p>`,
      is_pinned: true,
    });
  }

  // Record initial timeline event
  await supabase.from('activity_logs').insert({
    user_id: input.userId,
    application_id: createdApp.id,
    event_type: 'application_created',
    description: `Application created for ${input.jobTitle.trim()} at ${company.name} (${input.campusType === 'on_campus' ? 'On-Campus' : 'Off-Campus'})`,
    new_value: createdApp.status,
  });

  const full = await getApplicationById(createdApp.id);
  if (!full) throw new Error('Failed to load created application.');
  return full;
}

export async function updateApplication(
  id: string,
  updates: Partial<Application>,
): Promise<Application> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const payload: Partial<Application> = { ...updates };
  if ('job_url' in payload) {
    payload.normalised_job_url = normaliseJobUrl(payload.job_url);
  }

  const { data, error } = await supabase
    .from('applications')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw error;
  return data as Application;
}

export async function changeApplicationStatus(
  applicationId: string,
  newStatus: ApplicationStatus,
  note?: string,
): Promise<Application> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase.rpc('change_application_status', {
    p_application_id: applicationId,
    p_new_status: newStatus,
    p_note: note ?? null,
  });

  if (error) throw error;
  return data as Application;
}

export async function toggleFavouriteApplication(
  id: string,
  isFavourite: boolean,
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('applications')
    .update({ is_favourite: isFavourite })
    .eq('id', id);
  if (error) throw error;
}

export async function archiveApplication(id: string, userId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('applications')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;

  await supabase.from('activity_logs').insert({
    user_id: userId,
    application_id: id,
    event_type: 'application_archived',
    description: 'Application archived',
  });
}

export async function restoreArchivedApplication(id: string, userId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('applications')
    .update({ archived_at: null })
    .eq('id', id);
  if (error) throw error;

  await supabase.from('activity_logs').insert({
    user_id: userId,
    application_id: id,
    event_type: 'application_restored',
    description: 'Application restored from archive',
  });
}

export async function softDeleteApplication(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('soft_delete_application', {
    p_application_id: id,
  });
  if (error) throw error;
}

export async function restoreDeletedApplication(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('restore_application', {
    p_application_id: id,
  });
  if (error) throw error;
}

export async function permanentlyDeleteApplication(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  // Clean up application-owned attachments in Storage (never touch shared resume_versions)
  const { data: atts } = await supabase
    .from('attachments')
    .select('storage_path')
    .eq('application_id', id);

  const paths = ((atts ?? []) as { storage_path: string }[]).map((a) => a.storage_path);
  if (paths.length > 0) {
    await supabase.storage.from('attachments').remove(paths);
    await supabase.storage.from('resources').remove(paths);
  }

  const { error } = await supabase.from('applications').delete().eq('id', id);
  if (error) throw error;
}

export async function emptyTrash(deletedIds: string[]): Promise<void> {
  await Promise.all(deletedIds.map((id) => permanentlyDeleteApplication(id)));
}

export async function bulkUpdateApplicationStatus(
  ids: string[],
  status: ApplicationStatus,
): Promise<void> {
  await Promise.all(ids.map((id) => changeApplicationStatus(id, status)));
}

export async function bulkArchiveApplications(ids: string[], userId: string): Promise<void> {
  await Promise.all(ids.map((id) => archiveApplication(id, userId)));
}

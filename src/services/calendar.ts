import { supabase } from '@/lib/supabase';
import type { CampusType } from '@/types/domain';

export type CalendarEventCategory =
  | 'round'
  | 'deadline'
  | 'followup'
  | 'task'
  | 'applied'
  | 'manual';

export interface UnifiedCalendarEvent {
  id: string;
  sourceId: string;
  title: string;
  start: string;
  end?: string;
  allDay?: boolean;
  category: CalendarEventCategory;
  campusType?: CampusType;
  applicationId?: string | null;
  companyName?: string;
  description?: string | null;
  color: string;
  isManual: boolean;
}

export interface ManualCalendarEventRecord {
  id: string;
  user_id: string;
  application_id: string | null;
  title: string;
  description: string | null;
  event_type: string;
  start_at: string;
  end_at: string | null;
  timezone: string;
}

export async function listUnifiedCalendarEvents(): Promise<UnifiedCalendarEvent[]> {
  if (!supabase) return [];

  const [appsRes, roundsRes, tasksRes, manualRes] = await Promise.all([
    supabase
      .from('applications')
      .select(
        'id, job_title, campus_type, applied_date, application_deadline, registration_deadline, placement_drive_date, follow_up_date, deleted_at, archived_at, company:companies(name)',
      )
      .is('deleted_at', null)
      .is('archived_at', null),
    supabase
      .from('selection_rounds')
      .select(
        'id, application_id, round_name, scheduled_at, duration_minutes, venue, status, application:applications(id, job_title, campus_type, deleted_at, company:companies(name))',
      )
      .not('scheduled_at', 'is', null),
    supabase
      .from('tasks')
      .select(
        'id, application_id, title, due_date, status, archived_at, application:applications(id, campus_type, deleted_at, company:companies(name))',
      )
      .is('archived_at', null)
      .neq('status', 'cancelled')
      .not('due_date', 'is', null),
    supabase.from('calendar_events').select('*').order('start_at', { ascending: true }),
  ]);

  const events: UnifiedCalendarEvent[] = [];

  for (const app of (appsRes.data ?? []) as unknown as {
    id: string;
    job_title: string;
    campus_type: CampusType;
    applied_date: string | null;
    application_deadline: string | null;
    registration_deadline: string | null;
    placement_drive_date: string | null;
    follow_up_date: string | null;
    company?: { name: string } | null;
  }[]) {
    const comp = app.company?.name ?? 'Company';
    if (app.applied_date) {
      events.push({
        id: `applied-${app.id}`,
        sourceId: app.id,
        title: `Applied: ${comp} (${app.job_title})`,
        start: app.applied_date,
        allDay: true,
        category: 'applied',
        campusType: app.campus_type,
        applicationId: app.id,
        companyName: comp,
        color: '#2563eb',
        isManual: false,
      });
    }
    if (app.application_deadline) {
      events.push({
        id: `app-dl-${app.id}`,
        sourceId: app.id,
        title: `Deadline: ${comp} (${app.job_title})`,
        start: app.application_deadline,
        category: 'deadline',
        campusType: app.campus_type,
        applicationId: app.id,
        companyName: comp,
        color: '#ef4444',
        isManual: false,
      });
    }
    if (app.registration_deadline) {
      events.push({
        id: `reg-dl-${app.id}`,
        sourceId: app.id,
        title: `Reg. Deadline: ${comp}`,
        start: app.registration_deadline,
        category: 'deadline',
        campusType: app.campus_type,
        applicationId: app.id,
        companyName: comp,
        color: '#f97316',
        isManual: false,
      });
    }
    if (app.placement_drive_date) {
      events.push({
        id: `drive-${app.id}`,
        sourceId: app.id,
        title: `Placement Drive: ${comp}`,
        start: app.placement_drive_date,
        category: 'round',
        campusType: app.campus_type,
        applicationId: app.id,
        companyName: comp,
        color: '#a855f7',
        isManual: false,
      });
    }
    if (app.follow_up_date) {
      events.push({
        id: `followup-${app.id}`,
        sourceId: app.id,
        title: `Follow-up: ${comp}`,
        start: app.follow_up_date,
        allDay: true,
        category: 'followup',
        campusType: app.campus_type,
        applicationId: app.id,
        companyName: comp,
        color: '#06b6d4',
        isManual: false,
      });
    }
  }

  for (const r of (roundsRes.data ?? []) as unknown as {
    id: string;
    application_id: string;
    round_name: string;
    scheduled_at: string;
    duration_minutes: number | null;
    venue: string | null;
    application?: {
      id: string;
      job_title: string;
      campus_type: CampusType;
      deleted_at: string | null;
      company?: { name: string } | null;
    } | null;
  }[]) {
    if (r.application?.deleted_at) continue;
    const comp = r.application?.company?.name ?? 'Company';
    events.push({
      id: `round-${r.id}`,
      sourceId: r.id,
      title: `${comp}: ${r.round_name}`,
      start: r.scheduled_at,
      end: r.duration_minutes
        ? new Date(new Date(r.scheduled_at).getTime() + r.duration_minutes * 60_000).toISOString()
        : undefined,
      category: 'round',
      campusType: r.application?.campus_type,
      applicationId: r.application_id,
      companyName: comp,
      description: r.venue ? `Venue: ${r.venue}` : null,
      color: '#f59e0b',
      isManual: false,
    });
  }

  for (const t of (tasksRes.data ?? []) as unknown as {
    id: string;
    application_id: string | null;
    title: string;
    due_date: string;
    status: string;
    application?: {
      id: string;
      campus_type: CampusType;
      deleted_at: string | null;
      company?: { name: string } | null;
    } | null;
  }[]) {
    if (t.application?.deleted_at) continue;
    const comp = t.application?.company?.name;
    events.push({
      id: `task-${t.id}`,
      sourceId: t.id,
      title: comp ? `Task (${comp}): ${t.title}` : `Task: ${t.title}`,
      start: t.due_date,
      allDay: true,
      category: 'task',
      campusType: t.application?.campus_type,
      applicationId: t.application_id,
      companyName: comp,
      color: t.status === 'completed' ? '#10b981' : '#3b82f6',
      isManual: false,
    });
  }

  for (const m of (manualRes.data ?? []) as ManualCalendarEventRecord[]) {
    events.push({
      id: `manual-${m.id}`,
      sourceId: m.id,
      title: m.title,
      start: m.start_at,
      end: m.end_at ?? undefined,
      category: 'manual',
      applicationId: m.application_id,
      description: m.description,
      color: '#c5f82a',
      isManual: true,
    });
  }

  return events;
}

export async function createManualCalendarEvent(
  userId: string,
  input: {
    title: string;
    description?: string;
    event_type?: string;
    start_at: string;
    end_at?: string | null;
    application_id?: string | null;
    timezone?: string;
  },
): Promise<ManualCalendarEventRecord> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('calendar_events')
    .insert({
      user_id: userId,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      event_type: input.event_type || 'Manual Event',
      start_at: input.start_at,
      end_at: input.end_at || null,
      application_id: input.application_id || null,
      timezone: input.timezone || 'Asia/Kolkata',
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as ManualCalendarEventRecord;
}

export async function deleteManualCalendarEvent(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('calendar_events').delete().eq('id', id);
  if (error) throw error;
}

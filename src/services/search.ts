import { supabase } from '@/lib/supabase';

export interface SearchHit {
  id: string;
  group: 'Applications' | 'Job Descriptions' | 'Messages' | 'Tasks' | 'Resumes' | 'Resources';
  title: string;
  subtitle?: string;
  to: string;
}

export async function runGlobalSearch(rawQuery: string): Promise<SearchHit[]> {
  const q = rawQuery.trim();
  if (!supabase || q.length < 2) return [];

  const pattern = `%${q}%`;

  const [appsRes, jdRes, commRes, tasksRes, resumesRes, resourcesRes] = await Promise.all([
    supabase
      .from('applications')
      .select('id, job_title, job_id, status, company:companies(name)')
      .is('deleted_at', null)
      .or(`job_title.ilike.${pattern},job_id.ilike.${pattern}`)
      .limit(8),
    supabase
      .from('job_descriptions')
      .select('application_id, application:applications(id, job_title, company:companies(name))')
      .ilike('full_description', pattern)
      .limit(6),
    supabase
      .from('communications')
      .select('id, application_id, title, sender')
      .or(`title.ilike.${pattern},content.ilike.${pattern}`)
      .limit(6),
    supabase
      .from('tasks')
      .select('id, application_id, title, category')
      .ilike('title', pattern)
      .limit(6),
    supabase
      .from('resumes')
      .select('id, title, category, target_role')
      .or(`title.ilike.${pattern},target_role.ilike.${pattern}`)
      .limit(6),
    supabase
      .from('resources')
      .select('id, application_id, title, resource_type')
      .ilike('title', pattern)
      .limit(6),
  ]);

  const hits: SearchHit[] = [];

  for (const a of (appsRes.data ?? []) as unknown as {
    id: string;
    job_title: string;
    status: string;
    company?: { name: string } | null;
  }[]) {
    hits.push({
      id: `app-${a.id}`,
      group: 'Applications',
      title: `${a.company?.name ?? 'Company'} — ${a.job_title}`,
      subtitle: a.status,
      to: `/applications/${a.id}`,
    });
  }

  for (const j of (jdRes.data ?? []) as unknown as {
    application_id: string;
    application?: { id: string; job_title: string; company?: { name: string } | null } | null;
  }[]) {
    if (!j.application) continue;
    hits.push({
      id: `jd-${j.application_id}`,
      group: 'Job Descriptions',
      title: `JD: ${j.application.company?.name ?? ''} — ${j.application.job_title}`,
      to: `/applications/${j.application_id}`,
    });
  }

  for (const c of (commRes.data ?? []) as {
    id: string;
    application_id: string;
    title: string;
    sender: string | null;
  }[]) {
    hits.push({
      id: `comm-${c.id}`,
      group: 'Messages',
      title: c.title,
      subtitle: c.sender ?? undefined,
      to: `/applications/${c.application_id}`,
    });
  }

  for (const t of (tasksRes.data ?? []) as {
    id: string;
    application_id: string | null;
    title: string;
    category: string;
  }[]) {
    hits.push({
      id: `task-${t.id}`,
      group: 'Tasks',
      title: t.title,
      subtitle: t.category,
      to: t.application_id ? `/applications/${t.application_id}` : '/tasks',
    });
  }

  for (const r of (resumesRes.data ?? []) as {
    id: string;
    title: string;
    category: string;
  }[]) {
    hits.push({
      id: `res-${r.id}`,
      group: 'Resumes',
      title: r.title,
      subtitle: r.category,
      to: '/resumes',
    });
  }

  for (const res of (resourcesRes.data ?? []) as {
    id: string;
    application_id: string;
    title: string;
    resource_type: string;
  }[]) {
    hits.push({
      id: `rsc-${res.id}`,
      group: 'Resources',
      title: res.title,
      subtitle: res.resource_type,
      to: `/applications/${res.application_id}`,
    });
  }

  return hits;
}

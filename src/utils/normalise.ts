import type { ApplicationWithRelations, DuplicateMatch } from '@/types/models';

export function normaliseCompanyName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normaliseJobUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    const trackingParams = [
      'utm_source',
      'utm_medium',
      'utm_campaign',
      'utm_term',
      'utm_content',
      'ref',
      'source',
      'gh_src',
    ];
    trackingParams.forEach((p) => parsed.searchParams.delete(p));
    const pathname = parsed.pathname.replace(/\/+$/, '');
    const search = parsed.searchParams.toString();
    return `${parsed.protocol}//${parsed.hostname.toLowerCase()}${pathname}${search ? `?${search}` : ''}`;
  } catch {
    return rawUrl.trim().toLowerCase().replace(/\/+$/, '');
  }
}

export function findDuplicateApplications(
  candidate: {
    companyName: string;
    jobTitle: string;
    jobId?: string | null;
    jobUrl?: string | null;
  },
  existing: ApplicationWithRelations[],
): DuplicateMatch[] {
  const normCompany = normaliseCompanyName(candidate.companyName);
  const normRole = candidate.jobTitle.trim().toLowerCase();
  const normJobId = candidate.jobId?.trim().toLowerCase() || null;
  const normUrl = normaliseJobUrl(candidate.jobUrl);

  const matches: DuplicateMatch[] = [];

  for (const app of existing) {
    if (app.deleted_at) continue;
    const appCompanyNorm = app.company?.normalised_name ?? normaliseCompanyName(app.company?.name ?? '');
    const appRoleNorm = app.job_title.trim().toLowerCase();
    const appJobIdNorm = app.job_id?.trim().toLowerCase() || null;
    const appUrlNorm = app.normalised_job_url ?? normaliseJobUrl(app.job_url);

    let reason: DuplicateMatch['reason'] | null = null;

    if (normJobId && appJobIdNorm && appCompanyNorm === normCompany && normJobId === appJobIdNorm) {
      reason = 'same_company_job_id';
    } else if (normUrl && appUrlNorm && normUrl === appUrlNorm) {
      reason = 'same_job_url';
    } else if (
      normCompany &&
      normRole &&
      appCompanyNorm === normCompany &&
      (appRoleNorm === normRole || appRoleNorm.includes(normRole) || normRole.includes(appRoleNorm))
    ) {
      reason = 'similar_company_role';
    }

    if (reason) {
      matches.push({
        id: app.id,
        company_name: app.company?.name ?? candidate.companyName,
        job_title: app.job_title,
        job_id: app.job_id,
        job_url: app.job_url,
        status: app.status,
        applied_date: app.applied_date,
        reason,
      });
    }
  }

  return matches;
}

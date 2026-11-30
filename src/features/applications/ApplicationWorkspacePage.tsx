import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Archive, ArrowLeft, ExternalLink, Layers, Star, Trash2 } from 'lucide-react';
import { APPLICATION_STATUSES, type ApplicationStatus } from '@/types/domain';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  useApplication,
  useArchiveApplication,
  useChangeApplicationStatus,
  useSoftDeleteApplication,
  useToggleFavourite,
} from '@/hooks/useApplications';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/common/EmptyState';
import { PageSkeleton } from '@/components/common/Skeletons';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { OverviewTab } from './OverviewTab';
import { JobDescriptionTab } from '@/features/job-descriptions/JobDescriptionTab';
import { CompanyResearchTab } from '@/features/company-research/CompanyResearchTab';
import { SelectionRoundsTab } from '@/features/selection-rounds/SelectionRoundsTab';
import { CommunicationsTab } from '@/features/communications/CommunicationsTab';
import { PreparationTab } from '@/features/preparation/PreparationTab';
import { ApplicationResumeTab } from '@/features/resumes/ApplicationResumeTab';
import { ResourcesTab } from '@/features/resources/ResourcesTab';
import { InterviewExperienceTab } from '@/features/interview-experiences/InterviewExperienceTab';
import { TimelineTab } from '@/features/timeline/TimelineTab';
import { cn } from '@/lib/utils';

type WorkspaceTab =
  | 'overview'
  | 'jd'
  | 'research'
  | 'rounds'
  | 'communications'
  | 'preparation'
  | 'resume'
  | 'resources'
  | 'experience'
  | 'timeline';

export function ApplicationWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const { data: app, isLoading } = useApplication(id);
  const changeStatus = useChangeApplicationStatus();
  const toggleFav = useToggleFavourite();
  const archiveApp = useArchiveApplication();
  const softDelete = useSoftDeleteApplication();

  if (isLoading) return <PageSkeleton />;

  if (!app) {
    return (
      <EmptyState
        icon={Layers}
        title="Application not found"
        description="This application may have been deleted or does not exist."
        action={
          <Button variant="outline" onClick={() => navigate(-1)}>
            Go Back
          </Button>
        }
      />
    );
  }

  const isCampus = app.campus_type === 'on_campus';
  const tabs: { id: WorkspaceTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'jd', label: 'Job Description' },
    { id: 'research', label: 'Company Research' },
    { id: 'rounds', label: 'Selection Rounds' },
    { id: 'communications', label: isCampus ? 'TNP Messages' : 'Communication' },
    { id: 'preparation', label: 'Preparation' },
    { id: 'resume', label: 'Resume' },
    { id: 'resources', label: 'Resources' },
    { id: 'experience', label: 'Interview Experience' },
    { id: 'timeline', label: 'Timeline' },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="space-y-4 border-b border-border pb-5">
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs text-secondary-foreground"
          onClick={() => navigate(isCampus ? '/on-campus' : '/off-campus')}
        >
          <ArrowLeft className="h-3.5 w-3.5 mr-1" />
          Back to {isCampus ? 'On-Campus' : 'Off-Campus'}
        </Button>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                {app.company?.name}
              </h1>
              <span className="rounded border border-border bg-elevated px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                {isCampus ? 'On-Campus' : 'Off-Campus'}
              </span>
              {app.archived_at && (
                <span className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs text-amber-400">
                  Archived
                </span>
              )}
            </div>
            <p className="text-base text-secondary-foreground">{app.job_title}</p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              {app.applied_date && <span>Applied: {app.applied_date}</span>}
              {app.location && <span>• {app.location}</span>}
              {app.job_url && (
                <a
                  href={app.job_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-accent-accessible hover:underline"
                >
                  Original Posting <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Application status"
              value={app.status}
              onChange={(e) =>
                changeStatus.mutate({
                  id: app.id,
                  status: e.target.value as ApplicationStatus,
                })
              }
              className="h-9 rounded-md border border-border bg-card px-3 text-sm text-foreground"
            >
              {APPLICATION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <Button
              variant="outline"
              size="icon"
              onClick={() =>
                toggleFav.mutate({ id: app.id, isFavourite: !app.is_favourite })
              }
              aria-label={app.is_favourite ? 'Remove favourite' : 'Mark favourite'}
            >
              <Star
                className={cn('h-4 w-4', app.is_favourite && 'fill-amber-400 text-amber-400')}
              />
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                user &&
                archiveApp.mutate({
                  id: app.id,
                  userId: user.id,
                  restore: Boolean(app.archived_at),
                })
              }
              className="gap-1.5"
            >
              <Archive className="h-4 w-4" />
              {app.archived_at ? 'Restore' : 'Archive'}
            </Button>

            <Button
              variant="outline"
              size="icon"
              className="text-red-400 hover:text-red-400"
              onClick={() => setDeleteConfirmOpen(true)}
              aria-label="Delete application"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Workspace 10-tab bar */}
        <div className="flex gap-1 overflow-x-auto pt-2" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                activeTab === tab.id
                  ? 'bg-accent text-accent-foreground'
                  : 'text-secondary-foreground hover:bg-hover hover:text-foreground',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Panels */}
      {activeTab === 'overview' && <OverviewTab application={app} />}
      {activeTab === 'jd' && <JobDescriptionTab applicationId={app.id} />}
      {activeTab === 'research' && <CompanyResearchTab applicationId={app.id} />}
      {activeTab === 'rounds' && <SelectionRoundsTab applicationId={app.id} />}
      {activeTab === 'communications' && (
        <CommunicationsTab applicationId={app.id} isCampus={isCampus} />
      )}
      {activeTab === 'preparation' && <PreparationTab applicationId={app.id} />}
      {activeTab === 'resume' && <ApplicationResumeTab applicationId={app.id} />}
      {activeTab === 'resources' && <ResourcesTab applicationId={app.id} />}
      {activeTab === 'experience' && <InterviewExperienceTab applicationId={app.id} />}
      {activeTab === 'timeline' && <TimelineTab applicationId={app.id} />}

      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Move application to Trash?"
        description={`"${app.company?.name} — ${app.job_title}" will be moved to Trash and can be restored later from Settings.`}
        confirmLabel="Move to Trash"
        destructive
        loading={softDelete.isPending}
        onConfirm={async () => {
          await softDelete.mutateAsync(app.id);
          setDeleteConfirmOpen(false);
          navigate(isCampus ? '/on-campus' : '/off-campus');
        }}
      />
    </div>
  );
}

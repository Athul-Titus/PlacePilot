import { useMemo, useState } from 'react';
import { Briefcase, Kanban, Plus, Search, Table2 } from 'lucide-react';
import { APPLICATION_STATUSES, PRIORITIES, type ApplicationStatus } from '@/types/domain';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  useApplications,
  useArchiveApplication,
  useChangeApplicationStatus,
  useToggleFavourite,
} from '@/hooks/useApplications';
import { bulkArchiveApplications, bulkUpdateApplicationStatus } from '@/services/applications';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { PageSkeleton } from '@/components/common/Skeletons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { QuickAddModal } from '@/features/applications/QuickAddModal';
import { OffCampusTable } from './OffCampusTable';
import { OffCampusKanban } from './OffCampusKanban';

const VIEW_PREF_KEY = 'placepilot-offcampus-view';

export function OffCampusPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [view, setView] = useState<'table' | 'kanban'>(() => {
    const saved = window.localStorage.getItem(VIEW_PREF_KEY);
    return saved === 'kanban' ? 'kanban' : 'table';
  });
  const [showArchived, setShowArchived] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const { data: apps = [], isLoading } = useApplications({
    campusType: 'off_campus',
    onlyArchived: showArchived,
  });

  const changeStatus = useChangeApplicationStatus();
  const toggleFav = useToggleFavourite();
  const archiveApp = useArchiveApplication();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && a.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        a.job_title.toLowerCase().includes(q) ||
        (a.company?.name ?? '').toLowerCase().includes(q) ||
        (a.job_id ?? '').toLowerCase().includes(q) ||
        (a.location ?? '').toLowerCase().includes(q)
      );
    });
  }, [apps, search, statusFilter, priorityFilter]);

  const switchView = (next: 'table' | 'kanban') => {
    setView(next);
    window.localStorage.setItem(VIEW_PREF_KEY, next);
  };

  if (isLoading) return <PageSkeleton />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Off-Campus Applications"
        description="Optimised for high-volume external applications across Table and Kanban views."
        actions={
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-md border border-border bg-card p-0.5">
              <Button
                variant={view === 'table' ? 'default' : 'ghost'}
                size="sm"
                className="h-7 gap-1.5 px-2.5 text-xs"
                onClick={() => switchView('table')}
              >
                <Table2 className="h-3.5 w-3.5" />
                Table
              </Button>
              <Button
                variant={view === 'kanban' ? 'default' : 'ghost'}
                size="sm"
                className="h-7 gap-1.5 px-2.5 text-xs"
                onClick={() => switchView('kanban')}
              >
                <Kanban className="h-3.5 w-3.5" />
                Kanban
              </Button>
            </div>
            <Button size="sm" onClick={() => setQuickAddOpen(true)} className="gap-1.5">
              <Plus className="h-4 w-4" />
              Add Off-Campus
            </Button>
          </div>
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, role, location, job ID..."
            className="pl-8"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-md border border-border bg-card px-3 text-sm text-foreground"
        >
          <option value="all">All Statuses</option>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="h-9 rounded-md border border-border bg-card px-3 text-sm text-foreground"
        >
          <option value="all">All Priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p} className="capitalize">
              {p}
            </option>
          ))}
        </select>

        <Button
          variant={showArchived ? 'secondary' : 'outline'}
          size="sm"
          onClick={() => setShowArchived((v) => !v)}
        >
          {showArchived ? 'Viewing Archived' : 'Show Archived'}
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={showArchived ? 'No archived applications' : 'No Off-Campus applications yet'}
          description={
            search || statusFilter !== 'all' || priorityFilter !== 'all'
              ? 'Try clearing your active filters.'
              : 'Use Quick Add to record your first external application in under 30 seconds.'
          }
          action={
            !showArchived && (
              <Button size="sm" onClick={() => setQuickAddOpen(true)} className="gap-1.5">
                <Plus className="h-4 w-4" />
                Add Off-Campus Application
              </Button>
            )
          }
        />
      ) : view === 'table' ? (
        <OffCampusTable
          data={filtered}
          onStatusChange={(id, status) => changeStatus.mutate({ id, status })}
          onToggleFavourite={(id, next) => toggleFav.mutate({ id, isFavourite: next })}
          onArchive={(id, restore) => user && archiveApp.mutate({ id, userId: user.id, restore })}
          onBulkStatusChange={async (ids, status: ApplicationStatus) => {
            await bulkUpdateApplicationStatus(ids, status);
            void qc.invalidateQueries({ queryKey: ['applications'] });
            toast.success(`Updated ${ids.length} applications`);
          }}
          onBulkArchive={async (ids) => {
            if (!user) return;
            await bulkArchiveApplications(ids, user.id);
            void qc.invalidateQueries({ queryKey: ['applications'] });
            toast.success(`Archived ${ids.length} applications`);
          }}
        />
      ) : (
        <OffCampusKanban
          data={filtered}
          onStatusChange={(id, status) => changeStatus.mutate({ id, status })}
        />
      )}

      <QuickAddModal
        open={quickAddOpen}
        onOpenChange={setQuickAddOpen}
        defaultCampusType="off_campus"
      />
    </div>
  );
}

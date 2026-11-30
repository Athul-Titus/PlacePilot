import { cn } from '@/lib/utils';
import type { ApplicationStatus, RoundStatus } from '@/types/domain';

type AnyStatus = ApplicationStatus | RoundStatus | string;

function getStatusClasses(status: AnyStatus): string {
  switch (status) {
    case 'Applied':
    case 'Application Under Review':
      return 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/25';
    case 'Shortlisted':
      return 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 border-cyan-500/25';
    case 'In Progress':
    case 'On Hold':
    case 'Awaiting Result':
    case 'Rescheduled':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/25';
    case 'Assessment Scheduled':
    case 'Assessment Completed':
    case 'Upcoming':
      return 'bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/25';
    case 'Interview Scheduled':
    case 'Interview Completed':
      return 'bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/25';
    case 'Selected':
    case 'Offered':
    case 'Offer Accepted':
    case 'Cleared':
    case 'Completed':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/25';
    case 'Rejected':
    case 'Offer Declined':
    case 'Failed':
      return 'bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/25';
    case 'No Response':
      return 'bg-zinc-500/10 text-zinc-500 dark:text-zinc-400 border-zinc-500/20';
    default:
      return 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-300 border-zinc-500/25';
  }
}

export function StatusBadge({
  status,
  className,
}: {
  status: AnyStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        getStatusClasses(status),
        className,
      )}
    >
      {status}
    </span>
  );
}

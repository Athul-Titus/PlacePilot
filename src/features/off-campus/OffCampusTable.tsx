import { useMemo, useState } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table';
import { Link } from 'react-router-dom';
import {
  Archive,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  ExternalLink,
  Star,
} from 'lucide-react';
import { APPLICATION_STATUSES, type ApplicationStatus } from '@/types/domain';
import type { ApplicationWithRelations } from '@/types/models';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/common/StatusBadge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

interface OffCampusTableProps {
  data: ApplicationWithRelations[];
  onStatusChange: (id: string, status: ApplicationStatus) => void;
  onToggleFavourite: (id: string, next: boolean) => void;
  onArchive: (id: string, restore?: boolean) => void;
  onBulkStatusChange: (ids: string[], status: ApplicationStatus) => void;
  onBulkArchive: (ids: string[]) => void;
}

const COLUMN_STORAGE_KEY = 'placepilot-offcampus-columns';

export function OffCampusTable({
  data,
  onStatusChange,
  onToggleFavourite,
  onArchive,
  onBulkStatusChange,
  onBulkArchive,
}: OffCampusTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => {
    try {
      const saved = window.localStorage.getItem(COLUMN_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as VisibilityState) : { application_source: false };
    } catch {
      return { application_source: false };
    }
  });

  const handleVisibilityChange = (
    updater: VisibilityState | ((old: VisibilityState) => VisibilityState),
  ) => {
    setColumnVisibility((old) => {
      const next = typeof updater === 'function' ? updater(old) : updater;
      window.localStorage.setItem(COLUMN_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const columns = useMemo<ColumnDef<ApplicationWithRelations>[]>(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <input
            type="checkbox"
            aria-label="Select all rows"
            checked={table.getIsAllPageRowsSelected()}
            onChange={table.getToggleAllPageRowsSelectedHandler()}
            className="rounded border-border"
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            aria-label={`Select ${row.original.job_title}`}
            checked={row.getIsSelected()}
            onChange={row.getToggleSelectedHandler()}
            className="rounded border-border"
          />
        ),
        enableSorting: false,
        enableHiding: false,
      },
      {
        id: 'company',
        accessorFn: (row) => row.company?.name ?? '',
        header: ({ column }) => (
          <button
            type="button"
            className="inline-flex items-center gap-1 hover:text-foreground"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Company <ArrowUpDown className="h-3 w-3" />
          </button>
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-2 font-medium text-foreground">
            <button
              type="button"
              onClick={() => onToggleFavourite(row.original.id, !row.original.is_favourite)}
              aria-label={row.original.is_favourite ? 'Remove favourite' : 'Mark favourite'}
              className="text-muted-foreground hover:text-amber-400"
            >
              <Star
                className={cn(
                  'h-3.5 w-3.5',
                  row.original.is_favourite && 'fill-amber-400 text-amber-400',
                )}
              />
            </button>
            <Link
              to={`/applications/${row.original.id}`}
              className="hover:text-accent-accessible hover:underline truncate max-w-[160px]"
            >
              {row.original.company?.name ?? 'Unknown'}
            </Link>
          </div>
        ),
      },
      {
        accessorKey: 'job_title',
        header: 'Job Role',
        cell: ({ row }) => (
          <Link
            to={`/applications/${row.original.id}`}
            className="text-foreground hover:underline truncate block max-w-[200px]"
          >
            {row.original.job_title}
          </Link>
        ),
      },
      {
        accessorKey: 'applied_date',
        header: 'Applied',
        cell: ({ row }) => (
          <span className="font-mono text-xs text-secondary-foreground">
            {row.original.applied_date ?? '—'}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <select
            aria-label={`Status for ${row.original.job_title}`}
            value={row.original.status}
            onChange={(e) =>
              onStatusChange(row.original.id, e.target.value as ApplicationStatus)
            }
            className="h-7 rounded border border-border bg-elevated px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        ),
      },
      {
        accessorKey: 'location',
        header: 'Location',
        cell: ({ row }) => (
          <span className="text-xs text-secondary-foreground">
            {row.original.location || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'employment_type',
        header: 'Type',
        cell: ({ row }) => (
          <span className="text-xs text-secondary-foreground">
            {row.original.employment_type || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'application_source',
        header: 'Source',
        cell: ({ row }) => (
          <span className="text-xs text-secondary-foreground">
            {row.original.application_source || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'priority',
        header: 'Priority',
        cell: ({ row }) => (
          <span className="capitalize text-xs text-secondary-foreground">
            {row.original.priority}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7" asChild>
              <Link to={`/applications/${row.original.id}`} aria-label="Open workspace">
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => onArchive(row.original.id, Boolean(row.original.archived_at))}
              aria-label={row.original.archived_at ? 'Restore' : 'Archive'}
            >
              <Archive className="h-3.5 w-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    [onArchive, onStatusChange, onToggleFavourite],
  );

  const table = useReactTable({
    data,
    columns,
    state: { sorting, rowSelection, columnVisibility },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: handleVisibilityChange,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getRowId: (row) => row.id,
    initialState: { pagination: { pageSize: 25 } },
  });

  const selectedIds = Object.keys(rowSelection).filter((k) => rowSelection[k]);

  return (
    <div className="space-y-3">
      {/* Bulk bar + Column visibility */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {selectedIds.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-elevated px-3 py-1.5 text-xs">
            <span className="font-medium text-foreground">{selectedIds.length} selected</span>
            <select
              aria-label="Bulk status update"
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                onBulkStatusChange(selectedIds, e.target.value as ApplicationStatus);
                setRowSelection({});
                e.target.value = '';
              }}
              className="h-7 rounded border border-border bg-card px-2 text-xs text-foreground"
            >
              <option value="" disabled>
                Set status...
              </option>
              {APPLICATION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={() => {
                onBulkArchive(selectedIds);
                setRowSelection({});
              }}
            >
              Archive Selected
            </Button>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">
            Showing {table.getRowModel().rows.length} of {data.length} applications
          </span>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="hidden md:inline-flex h-8 gap-1.5 text-xs">
              <Columns3 className="h-3.5 w-3.5" />
              Columns
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {table
              .getAllColumns()
              .filter((col) => col.getCanHide())
              .map((col) => (
                <DropdownMenuItem
                  key={col.id}
                  onClick={(e) => {
                    e.preventDefault();
                    col.toggleVisibility(!col.getIsVisible());
                  }}
                >
                  <input
                    type="checkbox"
                    checked={col.getIsVisible()}
                    readOnly
                    className="rounded border-border"
                  />
                  <span className="capitalize">{col.id.replace('_', ' ')}</span>
                </DropdownMenuItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-elevated/60 text-xs font-medium text-secondary-foreground">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => (
                  <th key={header.id} className="px-3 py-2.5 whitespace-nowrap">
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border">
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="hover:bg-hover/60 transition-colors">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-3 py-2.5 whitespace-nowrap">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-2.5 md:hidden">
        {table.getRowModel().rows.map((row) => {
          const app = row.original;
          return (
            <div key={app.id} className="rounded-lg border border-border bg-card p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    to={`/applications/${app.id}`}
                    className="font-semibold text-foreground hover:underline block truncate"
                  >
                    {app.company?.name}
                  </Link>
                  <p className="text-sm text-secondary-foreground truncate">{app.job_title}</p>
                </div>
                <StatusBadge status={app.status} />
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Applied: {app.applied_date ?? '—'}</span>
                <Link
                  to={`/applications/${app.id}`}
                  className="text-accent-accessible font-medium hover:underline"
                >
                  Open Workspace →
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination */}
      {table.getPageCount() > 1 && (
        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-muted-foreground">
            Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="h-8"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

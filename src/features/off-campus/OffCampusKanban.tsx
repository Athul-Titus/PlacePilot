import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { ApplicationStatus } from '@/types/domain';
import type { ApplicationWithRelations } from '@/types/models';
import { StatusBadge } from '@/components/common/StatusBadge';
import { cn } from '@/lib/utils';

const KANBAN_COLUMNS: { id: ApplicationStatus; label: string }[] = [
  { id: 'Saved / Not Applied', label: 'Saved' },
  { id: 'Applied', label: 'Applied' },
  { id: 'Assessment Scheduled', label: 'Assessment' },
  { id: 'Shortlisted', label: 'Shortlisted' },
  { id: 'Interview Scheduled', label: 'Interview' },
  { id: 'Offered', label: 'Offered' },
  { id: 'Rejected', label: 'Rejected' },
  { id: 'No Response', label: 'No Response' },
];

function KanbanCard({
  app,
  isOverlay = false,
}: {
  app: ApplicationWithRelations;
  isOverlay?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: app.id,
    data: { app },
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={style}
      {...(isOverlay ? {} : listeners)}
      {...(isOverlay ? {} : attributes)}
      className={cn(
        'rounded-md border border-border bg-card p-3 space-y-2 cursor-grab active:cursor-grabbing hover:border-zinc-600 transition-colors',
        isDragging && !isOverlay && 'opacity-40',
        isOverlay && 'shadow-xl ring-2 ring-accent',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-secondary-foreground truncate">
          {app.company?.name}
        </span>
        <span className="text-[10px] capitalize text-muted-foreground">{app.priority}</span>
      </div>
      <Link
        to={`/applications/${app.id}`}
        onClick={(e) => e.stopPropagation()}
        className="block text-sm font-medium text-foreground hover:underline line-clamp-2"
      >
        {app.job_title}
      </Link>
      {app.applied_date && (
        <p className="text-[11px] font-mono text-muted-foreground">{app.applied_date}</p>
      )}
    </div>
  );
}

function KanbanColumn({
  status,
  label,
  items,
}: {
  status: ApplicationStatus;
  label: string;
  items: ApplicationWithRelations[];
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex w-68 shrink-0 flex-col rounded-lg border border-border bg-elevated/40 p-2.5 transition-colors',
        isOver && 'border-accent bg-elevated/80',
      )}
    >
      <div className="mb-2.5 flex items-center justify-between px-1">
        <StatusBadge status={label} />
        <span className="text-xs font-mono text-muted-foreground">{items.length}</span>
      </div>
      <div className="flex-1 space-y-2 min-h-[120px]">
        {items.map((app) => (
          <KanbanCard key={app.id} app={app} />
        ))}
      </div>
    </div>
  );
}

interface OffCampusKanbanProps {
  data: ApplicationWithRelations[];
  onStatusChange: (id: string, status: ApplicationStatus) => void;
}

export function OffCampusKanban({ data, onStatusChange }: OffCampusKanbanProps) {
  const [activeApp, setActiveApp] = useState<ApplicationWithRelations | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const handleDragStart = (event: DragStartEvent) => {
    const app = data.find((a) => a.id === event.active.id);
    if (app) setActiveApp(app);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveApp(null);
    const { active, over } = event;
    if (!over) return;

    const appId = String(active.id);
    const targetStatus = over.id as ApplicationStatus;
    const current = data.find((a) => a.id === appId);
    if (current && current.status !== targetStatus) {
      onStatusChange(appId, targetStatus);
    }
  };

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex gap-3 overflow-x-auto pb-4">
        {KANBAN_COLUMNS.map((col) => {
          const items = data.filter((a) => a.status === col.id);
          return (
            <KanbanColumn key={col.id} status={col.id} label={col.label} items={items} />
          );
        })}
      </div>
      <DragOverlay>{activeApp ? <KanbanCard app={activeApp} isOverlay /> : null}</DragOverlay>
    </DndContext>
  );
}

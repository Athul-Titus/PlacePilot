import { useMemo, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import timeGridPlugin from '@fullcalendar/react/timegrid';
import listPlugin from '@fullcalendar/react/list';
import interactionPlugin from '@fullcalendar/react/interaction';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  createManualCalendarEvent,
  deleteManualCalendarEvent,
  listUnifiedCalendarEvents,
  type CalendarEventCategory,
  type UnifiedCalendarEvent,
} from '@/services/calendar';
import { PageHeader } from '@/components/common/PageHeader';
import { PageSkeleton } from '@/components/common/Skeletons';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export function CalendarPage() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const [categoryFilter, setCategoryFilter] = useState<'all' | CalendarEventCategory>('all');
  const [campusFilter, setCampusFilter] = useState<'all' | 'on_campus' | 'off_campus'>('all');
  const [selectedEvent, setSelectedEvent] = useState<UnifiedCalendarEvent | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startAt, setStartAt] = useState(() => new Date().toISOString().slice(0, 16));

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['calendar-events-unified'],
    queryFn: listUnifiedCalendarEvents,
  });

  const createMut = useMutation({
    mutationFn: () =>
      createManualCalendarEvent(user!.id, {
        title,
        description,
        start_at: new Date(startAt).toISOString(),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['calendar-events-unified'] });
      setCreateOpen(false);
      setTitle('');
      setDescription('');
      toast.success('Calendar event added');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to create event'),
  });

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (categoryFilter !== 'all' && ev.category !== categoryFilter) return false;
      if (campusFilter !== 'all' && ev.campusType && ev.campusType !== campusFilter) return false;
      return true;
    });
  }, [events, categoryFilter, campusFilter]);

  if (isLoading) return <PageSkeleton />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Calendar"
        description="Unified schedule for rounds, assessments, interviews, deadlines, tasks, and manual events (Asia/Kolkata)."
        actions={
          <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5">
            <Plus className="h-4 w-4" />
            Add Event
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2.5">
        <select
          aria-label="Filter by event type"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | CalendarEventCategory)}
          className="h-9 rounded-md border border-border bg-card px-3 text-sm"
        >
          <option value="all">All Event Types</option>
          <option value="round">Selection Rounds</option>
          <option value="deadline">Deadlines</option>
          <option value="followup">Follow-ups</option>
          <option value="task">Task Due Dates</option>
          <option value="manual">Manual Events</option>
        </select>

        <select
          aria-label="Filter by campus type"
          value={campusFilter}
          onChange={(e) =>
            setCampusFilter(e.target.value as 'all' | 'on_campus' | 'off_campus')
          }
          className="h-9 rounded-md border border-border bg-card px-3 text-sm"
        >
          <option value="all">All Campus Types</option>
          <option value="on_campus">On-Campus</option>
          <option value="off_campus">Off-Campus</option>
        </select>
      </div>

      <Card>
        <CardContent className="p-4">
          <FullCalendar
            plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek',
            }}
            events={filteredEvents.map((e) => ({
              id: e.id,
              title: e.title,
              start: e.start,
              end: e.end,
              allDay: e.allDay,
              backgroundColor: e.color,
              borderColor: e.color,
              textColor: e.category === 'manual' ? '#09090b' : '#ffffff',
              extendedProps: e,
            }))}
            eventClick={(info) => {
              const ev = info.event.extendedProps as UnifiedCalendarEvent;
              setSelectedEvent(ev);
            }}
            height="auto"
          />
        </CardContent>
      </Card>

      {/* Event Details Modal */}
      <Dialog open={Boolean(selectedEvent)} onOpenChange={(o) => !o && setSelectedEvent(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedEvent?.title}</DialogTitle>
          </DialogHeader>
          {selectedEvent && (
            <div className="space-y-3 text-sm text-secondary-foreground">
              <p className="font-mono text-foreground">
                {format(new Date(selectedEvent.start), 'dd MMM yyyy, HH:mm')}
              </p>
              {selectedEvent.description && <p>{selectedEvent.description}</p>}
              <div className="flex items-center justify-between pt-2">
                {selectedEvent.applicationId ? (
                  <Button size="sm" asChild>
                    <Link to={`/applications/${selectedEvent.applicationId}`}>
                      Open Application <ExternalLink className="h-3.5 w-3.5 ml-1.5" />
                    </Link>
                  </Button>
                ) : (
                  <span />
                )}
                {selectedEvent.isManual && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={async () => {
                      await deleteManualCalendarEvent(selectedEvent.sourceId);
                      void qc.invalidateQueries({ queryKey: ['calendar-events-unified'] });
                      setSelectedEvent(null);
                      toast.success('Event deleted');
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Manual Event Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Manual Calendar Event</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              placeholder="Event Title *"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Input
              type="datetime-local"
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
            />
            <textarea
              rows={3}
              placeholder="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!title.trim() || createMut.isPending}
              onClick={() => createMut.mutate()}
            >
              {createMut.isPending ? 'Saving...' : 'Save Event'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

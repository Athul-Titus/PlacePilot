import { useEffect } from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';
import { listUnifiedCalendarEvents } from '@/services/calendar';
import {
  listReminders,
  markAllRemindersRead,
  markReminderRead,
  syncUpcomingReminders,
} from '@/services/reminders';
import { Button } from '@/components/ui/button';

export function NotificationsPopover() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: events = [] } = useQuery({
    queryKey: ['calendar-events-unified'],
    queryFn: listUnifiedCalendarEvents,
    enabled: Boolean(user),
  });

  const { data: reminders = [] } = useQuery({
    queryKey: ['reminders'],
    queryFn: listReminders,
    enabled: Boolean(user),
  });

  useEffect(() => {
    if (!user || events.length === 0) return;
    void syncUpcomingReminders(user.id, events).then(() => {
      void qc.invalidateQueries({ queryKey: ['reminders'] });
    });
  }, [user, events, qc]);

  const unreadCount = reminders.filter((r) => !r.is_read).length;

  return (
    <PopoverPrimitive.Root>
      <PopoverPrimitive.Trigger asChild>
        <Button variant="ghost" size="icon" className="relative h-8 w-8" aria-label="Notifications">
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="end"
          sideOffset={8}
          className="z-50 w-80 rounded-lg border border-border bg-card p-3 shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-border pb-2">
            <span className="text-sm font-semibold text-foreground">Reminders</span>
            {unreadCount > 0 && user && (
              <button
                type="button"
                onClick={async () => {
                  await markAllRemindersRead(user.id);
                  void qc.invalidateQueries({ queryKey: ['reminders'] });
                }}
                className="inline-flex items-center gap-1 text-xs text-accent-accessible hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>

          <div className="mt-2 max-h-72 overflow-y-auto space-y-1.5">
            {reminders.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No upcoming reminders in the next 7 days.
              </p>
            ) : (
              reminders.map((r) => (
                <div
                  key={r.id}
                  onClick={async () => {
                    if (!r.is_read) {
                      await markReminderRead(r.id);
                      void qc.invalidateQueries({ queryKey: ['reminders'] });
                    }
                  }}
                  className={`rounded-md border p-2.5 text-xs transition-colors ${
                    r.is_read
                      ? 'border-border bg-background/40 text-muted-foreground'
                      : 'border-accent/40 bg-elevated text-foreground'
                  }`}
                >
                  {r.application_id ? (
                    <Link to={`/applications/${r.application_id}`} className="font-medium hover:underline">
                      {r.title}
                    </Link>
                  ) : (
                    <p className="font-medium">{r.title}</p>
                  )}
                  {r.description && <p className="mt-0.5 text-secondary-foreground">{r.description}</p>}
                </div>
              ))
            )}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

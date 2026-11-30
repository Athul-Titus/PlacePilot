import { NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PRIMARY_NAV_ITEMS } from './navItems';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col bg-sidebar border-r border-border">
      {/* Brand header */}
      <div
        className={cn(
          'flex h-14 items-center border-b border-border px-3',
          collapsed && !isMobile ? 'justify-center' : 'justify-between',
        )}
      >
        <NavLink
          to="/"
          onClick={isMobile ? onCloseMobile : undefined}
          className="flex items-center gap-2.5 font-semibold tracking-tight text-foreground"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground font-bold text-sm">
            P
          </span>
          {(!collapsed || isMobile) && <span className="text-base">PlacePilot</span>}
        </NavLink>

        {isMobile ? (
          <Button variant="ghost" size="icon" onClick={onCloseMobile} aria-label="Close navigation">
            <X className="h-4 w-4" />
          </Button>
        ) : (
          !collapsed && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          )
        )}
      </div>

      {/* Nav links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3" aria-label="Primary Navigation">
        <TooltipProvider delayDuration={150}>
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const link = (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={isMobile ? onCloseMobile : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-colors',
                    collapsed && !isMobile && 'justify-center px-0',
                    isActive
                      ? 'bg-accent text-accent-foreground'
                      : 'text-secondary-foreground hover:bg-hover hover:text-foreground',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {(!collapsed || isMobile) && <span>{item.label}</span>}
              </NavLink>
            );

            if (collapsed && !isMobile) {
              return (
                <Tooltip key={item.to}>
                  <TooltipTrigger asChild>{link}</TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              );
            }
            return link;
          })}
        </TooltipProvider>
      </nav>

      {/* Expand button when collapsed */}
      {!isMobile && collapsed && (
        <div className="border-t border-border p-2 flex justify-center">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden md:block shrink-0 transition-[width] duration-200',
          collapsed ? 'w-16' : 'w-60',
        )}
      >
        {navContent(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64">{navContent(true)}</aside>
        </div>
      )}
    </>
  );
}

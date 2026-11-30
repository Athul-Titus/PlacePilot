import { Bell, Menu, Moon, Plus, Search, Sun, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/app/ThemeProvider';

interface TopbarProps {
  onOpenMobileMenu: () => void;
  onOpenQuickAdd?: () => void;
  onOpenSearch?: () => void;
}

export function Topbar({ onOpenMobileMenu, onOpenQuickAdd, onOpenSearch }: TopbarProps) {
  const { resolvedTheme, setTheme } = useTheme();

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-card/60 px-4 backdrop-blur-xs">
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={onOpenSearch}
          className="h-8 w-44 sm:w-64 justify-between text-muted-foreground font-normal"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            <span className="truncate">Search applications...</span>
          </span>
          <kbd className="hidden sm:inline-flex items-center rounded border border-border bg-elevated px-1.5 text-[10px] font-mono text-secondary-foreground">
            Ctrl K
          </kbd>
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Button size="sm" onClick={onOpenQuickAdd} className="h-8 gap-1.5">
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Quick Add</span>
        </Button>

        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Notifications">
          <Bell className="h-4 w-4" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={toggleTheme}
          aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="User profile">
          <User className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}

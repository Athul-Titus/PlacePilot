import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { runGlobalSearch, type SearchHit } from '@/services/search';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

interface GlobalSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GlobalSearchDialog({ open, onOpenChange }: GlobalSearchDialogProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query), 250);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  const { data: hits = [], isFetching } = useQuery({
    queryKey: ['global-search', debounced],
    queryFn: () => runGlobalSearch(debounced),
    enabled: open && debounced.trim().length >= 2,
  });

  const grouped = hits.reduce<Record<string, SearchHit[]>>((acc, hit) => {
    (acc[hit.group] ??= []).push(hit);
    return acc;
  }, {});

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg p-0 overflow-hidden gap-0">
        <div className="flex items-center border-b border-border px-3">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search companies, roles, JDs, messages, tasks, resumes..."
            className="border-0 focus-visible:ring-0 h-11 bg-transparent"
          />
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {debounced.trim().length < 2 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              Type at least 2 characters to search across your workspace.
            </p>
          ) : isFetching ? (
            <p className="py-8 text-center text-xs text-muted-foreground">Searching...</p>
          ) : hits.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              No matching records found.
            </p>
          ) : (
            Object.entries(grouped).map(([group, groupHits]) => (
              <div key={group} className="mb-3 last:mb-0">
                <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group}
                </p>
                <div className="space-y-0.5">
                  {groupHits.map((hit) => (
                    <button
                      key={hit.id}
                      type="button"
                      onClick={() => {
                        onOpenChange(false);
                        setQuery('');
                        navigate(hit.to);
                      }}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm hover:bg-hover transition-colors"
                    >
                      <span className="truncate text-foreground">{hit.title}</span>
                      {hit.subtitle && (
                        <span className="ml-2 shrink-0 text-xs text-muted-foreground">
                          {hit.subtitle}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

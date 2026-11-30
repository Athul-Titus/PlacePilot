import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, Download, ExternalLink, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/AuthProvider';
import { getAttachmentSignedUrl } from '@/services/attachments';
import {
  RESOURCE_TYPES,
  createResource,
  deleteResource,
  listResources,
  togglePinResource,
  type ResourceType,
} from '@/services/resources';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/common/EmptyState';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export function ResourcesTab({ applicationId }: { applicationId: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [resourceType, setResourceType] = useState<ResourceType>('Website link');
  const [category, setCategory] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['resources', applicationId],
    queryFn: () => listResources(applicationId),
  });

  const createMut = useMutation({
    mutationFn: () =>
      createResource({
        userId: user!.id,
        applicationId,
        title,
        resource_type: resourceType,
        category,
        description,
        url,
        file,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['resources', applicationId] });
      setModalOpen(false);
      setTitle('');
      setCategory('');
      setUrl('');
      setDescription('');
      setFile(null);
      toast.success('Resource added');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to add resource'),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        (r.category ?? '').toLowerCase().includes(q) ||
        r.resource_type.toLowerCase().includes(q),
    );
  }, [items, search]);

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading resources...</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search resources..."
            className="pl-8"
          />
        </div>
        <Button size="sm" onClick={() => setModalOpen(true)} className="gap-1.5">
          <Plus className="h-4 w-4" />
          Add Resource
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No preparation resources yet"
          description="Save practice links, previous placement papers, PDFs, or video guides here."
          action={
            <Button size="sm" onClick={() => setModalOpen(true)} className="gap-1.5">
              <Plus className="h-4 w-4" />
              Add Resource
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((r) => (
            <Card key={r.id} className={r.is_pinned ? 'border-accent/50' : undefined}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-medium text-foreground">{r.title}</h4>
                    <p className="text-xs text-muted-foreground">
                      {r.resource_type}
                      {r.category ? ` • ${r.category}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={async () => {
                        await togglePinResource(r.id, !r.is_pinned);
                        void qc.invalidateQueries({ queryKey: ['resources', applicationId] });
                      }}
                      aria-label={r.is_pinned ? 'Unpin' : 'Pin'}
                    >
                      <Pin
                        className={`h-3.5 w-3.5 ${r.is_pinned ? 'fill-accent text-accent' : ''}`}
                      />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-red-400 hover:text-red-400"
                      onClick={async () => {
                        await deleteResource(r);
                        void qc.invalidateQueries({ queryKey: ['resources', applicationId] });
                        toast.success('Resource deleted');
                      }}
                      aria-label="Delete resource"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                {r.description && <p className="text-xs text-secondary-foreground">{r.description}</p>}
                <div className="flex items-center gap-3 pt-1">
                  {r.url && (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-accent-accessible hover:underline"
                    >
                      Open Link <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {r.attachment && (
                    <button
                      type="button"
                      onClick={async () => {
                        const signed = await getAttachmentSignedUrl(
                          r.attachment!.storage_path,
                          'resources',
                        );
                        window.open(signed, '_blank', 'noopener,noreferrer');
                      }}
                      className="inline-flex items-center gap-1 text-xs text-accent-accessible hover:underline"
                    >
                      <Download className="h-3 w-3" /> {r.attachment.file_name}
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Preparation Resource</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              placeholder="Resource Title *"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value as ResourceType)}
                className="flex h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
              >
                {RESOURCE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <Input
                placeholder="Category (e.g. DSA, System Design)"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
            <Input
              type="url"
              placeholder="URL (optional)"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            <Input
              type="file"
              accept=".pdf,.docx,.png,.jpg,.jpeg,.webp,.txt"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <textarea
              rows={2}
              placeholder="Description / notes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!title.trim() || createMut.isPending}
              onClick={() => createMut.mutate()}
            >
              {createMut.isPending ? 'Saving...' : 'Save Resource'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

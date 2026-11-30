import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
  Archive,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  RESUME_CATEGORIES,
  archiveResume,
  createResumeWithVersion,
  deleteResumeVersion,
  getDefaultResumeVersionId,
  getResumeSignedUrl,
  listAllApplicationResumeLinks,
  listResumes,
  setDefaultResumeVersionId,
  uploadResumeVersion,
  type ResumeCollection,
  type ResumeVersion,
} from '@/services/resumes';
import { computeResumeVersionMetrics } from './resumeStats';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { PageSkeleton } from '@/components/common/Skeletons';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export function ResumeVaultPage() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showArchived, setShowArchived] = useState(false);

  const [newResumeOpen, setNewResumeOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<string>('Master Resume');
  const [customCategory, setCustomCategory] = useState('');
  const [newTargetRole, setNewTargetRole] = useState('');
  const [newVersionLabel, setNewVersionLabel] = useState('V1');
  const [newFile, setNewFile] = useState<File | null>(null);

  const [versionModalResume, setVersionModalResume] = useState<ResumeCollection | null>(null);
  const [versionLabel, setVersionLabel] = useState('');
  const [versionNotes, setVersionNotes] = useState('');
  const [versionFile, setVersionFile] = useState<File | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState('');

  const { data: resumes = [], isLoading } = useQuery({
    queryKey: ['resumes', showArchived],
    queryFn: () => listResumes(showArchived),
  });

  const { data: defaultVersionId } = useQuery({
    queryKey: ['default-resume-version', user?.id],
    queryFn: () => (user ? getDefaultResumeVersionId(user.id) : Promise.resolve(null)),
    enabled: Boolean(user),
  });

  const { data: appLinks = [] } = useQuery({
    queryKey: ['application-resume-links-all'],
    queryFn: listAllApplicationResumeLinks,
  });

  const createMut = useMutation({
    mutationFn: () => {
      if (!user || !newFile) throw new Error('File is required');
      const resolvedCat =
        newCategory === 'Custom' && customCategory.trim() ? customCategory.trim() : newCategory;
      return createResumeWithVersion({
        userId: user.id,
        title: newTitle,
        category: resolvedCat,
        targetRole: newTargetRole,
        versionLabel: newVersionLabel,
        file: newFile,
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['resumes'] });
      setNewResumeOpen(false);
      setNewTitle('');
      setNewTargetRole('');
      setNewVersionLabel('V1');
      setNewFile(null);
      toast.success('Resume uploaded to Vault');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Upload failed'),
  });

  const addVersionMut = useMutation({
    mutationFn: () => {
      if (!user || !versionModalResume || !versionFile) throw new Error('File is required');
      return uploadResumeVersion({
        userId: user.id,
        resumeId: versionModalResume.id,
        versionLabel: versionLabel || `V${(versionModalResume.versions?.length ?? 0) + 1}`,
        description: versionNotes,
        file: versionFile,
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['resumes'] });
      setVersionModalResume(null);
      setVersionLabel('');
      setVersionNotes('');
      setVersionFile(null);
      toast.success('New immutable version uploaded');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Upload failed'),
  });

  const setDefaultMut = useMutation({
    mutationFn: (versionId: string | null) => setDefaultResumeVersionId(user!.id, versionId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['default-resume-version'] });
      toast.success('Default resume updated');
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resumes.filter((r) => {
      if (showArchived ? !r.archived_at : Boolean(r.archived_at)) return false;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        (r.target_role ?? '').toLowerCase().includes(q)
      );
    });
  }, [resumes, search, categoryFilter, showArchived]);

  const handlePreview = async (v: ResumeVersion) => {
    try {
      const url = await getResumeSignedUrl(v.storage_path);
      if (v.mime_type === 'application/pdf') {
        setPreviewTitle(`${v.version_label} — ${v.file_name}`);
        setPreviewUrl(url);
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to open resume');
    }
  };

  const handleDownload = async (v: ResumeVersion) => {
    try {
      const url = await getResumeSignedUrl(v.storage_path);
      const a = document.createElement('a');
      a.href = url;
      a.download = v.file_name;
      a.click();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Download failed');
    }
  };

  if (isLoading) return <PageSkeleton />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Resume Vault"
        description="Private, versioned resume storage. Submitted versions are immutable and never overwritten."
        actions={
          <Button size="sm" onClick={() => setNewResumeOpen(true)} className="gap-1.5">
            <Plus className="h-4 w-4" />
            Upload Resume
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search resumes, roles, categories..."
            className="pl-8"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-9 rounded-md border border-border bg-card px-3 text-sm text-foreground"
        >
          <option value="all">All Categories</option>
          {RESUME_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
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
          icon={FileText}
          title="No resumes in Vault"
          description="Upload your Master Resume or role-specific PDFs/DOCX files to link them to applications."
          action={
            <Button size="sm" onClick={() => setNewResumeOpen(true)} className="gap-1.5">
              <Plus className="h-4 w-4" />
              Upload First Resume
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((resume) => {
            const versions = [...(resume.versions ?? [])].sort(
              (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
            );
            return (
              <Card key={resume.id}>
                <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle>{resume.title}</CardTitle>
                      <span className="rounded border border-border bg-elevated px-2 py-0.5 text-xs text-secondary-foreground">
                        {resume.category}
                      </span>
                      {resume.target_role && (
                        <span className="text-xs text-muted-foreground">
                          • {resume.target_role}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1.5 text-xs"
                      onClick={() => {
                        setVersionModalResume(resume);
                        setVersionLabel(`V${versions.length + 1}`);
                      }}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      New Version
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 text-xs"
                      onClick={async () => {
                        await archiveResume(resume.id, Boolean(resume.archived_at));
                        void qc.invalidateQueries({ queryKey: ['resumes'] });
                        toast.success(resume.archived_at ? 'Resume restored' : 'Resume archived');
                      }}
                    >
                      <Archive className="h-3.5 w-3.5 mr-1" />
                      {resume.archived_at ? 'Restore' : 'Archive'}
                    </Button>
                  </div>
                </CardHeader>

                <CardContent>
                  <div className="divide-y divide-border rounded-md border border-border">
                    {versions.map((v) => {
                      const isDefault = defaultVersionId === v.id;
                      const stats = computeResumeVersionMetrics(v.id, appLinks);
                      return (
                        <div
                          key={v.id}
                          className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-foreground">
                                {v.version_label}
                              </span>
                              <span className="truncate text-sm text-secondary-foreground">
                                {v.file_name}
                              </span>
                              {isDefault && (
                                <span className="inline-flex items-center gap-1 rounded bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-accent-foreground">
                                  <CheckCircle2 className="h-3 w-3" /> Default
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                              <span>{format(new Date(v.created_at), 'dd MMM yyyy')}</span>
                              <span>• {(v.file_size / 1024).toFixed(0)} KB</span>
                              <span>• Used in {stats.totalApplications} apps</span>
                              {stats.shortlistRatePct !== null && (
                                <span>
                                  • Shortlist: {stats.shortlisted}/{stats.totalApplications} (
                                  {stats.shortlistRatePct}%)
                                </span>
                              )}
                              {stats.offerRatePct !== null && (
                                <span>
                                  • Offers: {stats.offers}/{stats.totalApplications} (
                                  {stats.offerRatePct}%)
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              variant={isDefault ? 'secondary' : 'ghost'}
                              size="sm"
                              className="h-7 px-2 text-xs gap-1"
                              onClick={() => setDefaultMut.mutate(isDefault ? null : v.id)}
                            >
                              <Star
                                className={`h-3.5 w-3.5 ${isDefault ? 'fill-accent text-accent' : ''}`}
                              />
                              {isDefault ? 'Default' : 'Set Default'}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => void handlePreview(v)}
                              aria-label="Preview"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => void handleDownload(v)}
                              aria-label="Download"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-red-400 hover:text-red-400"
                              onClick={async () => {
                                try {
                                  await deleteResumeVersion(v);
                                  void qc.invalidateQueries({ queryKey: ['resumes'] });
                                  toast.success('Version deleted');
                                } catch (err) {
                                  toast.error(
                                    err instanceof Error ? err.message : 'Cannot delete version',
                                  );
                                }
                              }}
                              aria-label="Delete version"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Upload New Resume Modal */}
      <Dialog open={newResumeOpen} onOpenChange={setNewResumeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload New Resume</DialogTitle>
            <DialogDescription>
              Stored privately in Supabase Storage. Supported formats: PDF, DOCX (max 10 MB).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-secondary-foreground">Title *</label>
              <Input
                placeholder="e.g. Master Software Engineer Resume"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-secondary-foreground">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
                >
                  {RESUME_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="Custom">Custom...</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-secondary-foreground">
                  Version Label
                </label>
                <Input value={newVersionLabel} onChange={(e) => setNewVersionLabel(e.target.value)} />
              </div>
            </div>
            {newCategory === 'Custom' && (
              <Input
                placeholder="Custom category name"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
              />
            )}
            <div className="space-y-1">
              <label className="text-xs font-medium text-secondary-foreground">Target Role</label>
              <Input
                placeholder="e.g. SDE Intern / ML Engineer"
                value={newTargetRole}
                onChange={(e) => setNewTargetRole(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-secondary-foreground">File (PDF/DOCX) *</label>
              <Input
                type="file"
                accept=".pdf,.docx"
                onChange={(e) => setNewFile(e.target.files?.[0] ?? null)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewResumeOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!newTitle.trim() || !newFile || createMut.isPending}
              onClick={() => createMut.mutate()}
            >
              {createMut.isPending ? 'Uploading...' : 'Upload'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload New Version Modal */}
      <Dialog
        open={Boolean(versionModalResume)}
        onOpenChange={(o) => !o && setVersionModalResume(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload New Version — {versionModalResume?.title}</DialogTitle>
            <DialogDescription>
              Creates an immutable new version without overwriting earlier submitted files.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-secondary-foreground">Version Label *</label>
              <Input value={versionLabel} onChange={(e) => setVersionLabel(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-secondary-foreground">Notes</label>
              <Input
                placeholder="What changed in this version?"
                value={versionNotes}
                onChange={(e) => setVersionNotes(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-secondary-foreground">File (PDF/DOCX) *</label>
              <Input
                type="file"
                accept=".pdf,.docx"
                onChange={(e) => setVersionFile(e.target.files?.[0] ?? null)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVersionModalResume(null)}>
              Cancel
            </Button>
            <Button
              disabled={!versionFile || addVersionMut.isPending}
              onClick={() => addVersionMut.mutate()}
            >
              {addVersionMut.isPending ? 'Uploading...' : 'Upload Version'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* PDF Preview Modal */}
      <Dialog open={Boolean(previewUrl)} onOpenChange={(o) => !o && setPreviewUrl(null)}>
        <DialogContent className="max-w-4xl h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{previewTitle}</DialogTitle>
          </DialogHeader>
          {previewUrl && (
            <iframe
              src={previewUrl}
              title={previewTitle}
              className="flex-1 w-full rounded border border-border bg-white"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

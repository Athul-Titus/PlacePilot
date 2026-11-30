import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { CheckCircle2, Download, Eye, FileText, Plus, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  createResumeWithVersion,
  getResumeSignedUrl,
  linkResumeToApplication,
  listAllResumeVersions,
  listApplicationResumes,
  type ResumeVersion,
} from '@/services/resumes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export function ApplicationResumeTab({ applicationId }: { applicationId: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const [selectedVersionId, setSelectedVersionId] = useState('');
  const [purpose, setPurpose] = useState<'submitted' | 'interview' | 'reference'>('submitted');
  const [notes, setNotes] = useState('');

  const [tailoredTitle, setTailoredTitle] = useState('');
  const [tailoredLabel, setTailoredLabel] = useState('V1');
  const [tailoredFile, setTailoredFile] = useState<File | null>(null);

  const { data: allVersions = [] } = useQuery({
    queryKey: ['resume-versions-all'],
    queryFn: listAllResumeVersions,
  });

  const { data: history = [], isLoading } = useQuery({
    queryKey: ['application-resumes', applicationId],
    queryFn: () => listApplicationResumes(applicationId),
  });

  const linkMut = useMutation({
    mutationFn: () =>
      linkResumeToApplication({
        userId: user!.id,
        applicationId,
        resumeVersionId: selectedVersionId,
        purpose,
        isSubmitted: purpose === 'submitted',
        notes,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['application-resumes', applicationId] });
      setSelectedVersionId('');
      setNotes('');
      toast.success('Resume linked to application');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to link resume'),
  });

  const uploadTailoredMut = useMutation({
    mutationFn: async () => {
      if (!user || !tailoredFile) throw new Error('File is required');
      const { version } = await createResumeWithVersion({
        userId: user.id,
        title: tailoredTitle.trim() || `Tailored Resume (${format(new Date(), 'dd MMM')})`,
        category: 'Company Specific',
        versionLabel: tailoredLabel || 'V1',
        file: tailoredFile,
      });
      return linkResumeToApplication({
        userId: user.id,
        applicationId,
        resumeVersionId: version.id,
        purpose: 'submitted',
        isSubmitted: true,
        notes: 'Company-specific tailored resume',
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['application-resumes', applicationId] });
      void qc.invalidateQueries({ queryKey: ['resumes'] });
      void qc.invalidateQueries({ queryKey: ['resume-versions-all'] });
      setTailoredTitle('');
      setTailoredFile(null);
      toast.success('Tailored resume uploaded and marked submitted');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Upload failed'),
  });

  const openFile = async (v: ResumeVersion, download = false) => {
    const url = await getResumeSignedUrl(v.storage_path);
    if (download) {
      const a = document.createElement('a');
      a.href = url;
      a.download = v.file_name;
      a.click();
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Select from Resume Vault</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <select
              aria-label="Select resume version"
              value={selectedVersionId}
              onChange={(e) => setSelectedVersionId(e.target.value)}
              className="flex h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
            >
              <option value="">Choose a resume version...</option>
              {allVersions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.resume?.title ?? 'Resume'} — {v.version_label} ({v.file_name})
                </option>
              ))}
            </select>
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                aria-label="Purpose"
                value={purpose}
                onChange={(e) =>
                  setPurpose(e.target.value as 'submitted' | 'interview' | 'reference')
                }
                className="flex h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
              >
                <option value="submitted">Submitted</option>
                <option value="interview">Intended for Interview</option>
                <option value="reference">Reference</option>
              </select>
              <Input
                placeholder="Notes (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <Button
              size="sm"
              disabled={!selectedVersionId || linkMut.isPending}
              onClick={() => linkMut.mutate()}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" />
              {linkMut.isPending ? 'Linking...' : 'Record Resume'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upload Company-Specific Resume</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                placeholder="Title (e.g. Amazon SDE Tailored)"
                value={tailoredTitle}
                onChange={(e) => setTailoredTitle(e.target.value)}
              />
              <Input
                placeholder="Version (e.g. V1)"
                value={tailoredLabel}
                onChange={(e) => setTailoredLabel(e.target.value)}
              />
            </div>
            <Input
              type="file"
              accept=".pdf,.docx"
              onChange={(e) => setTailoredFile(e.target.files?.[0] ?? null)}
            />
            <Button
              size="sm"
              disabled={!tailoredFile || uploadTailoredMut.isPending}
              onClick={() => uploadTailoredMut.mutate()}
              className="gap-1.5"
            >
              <Upload className="h-4 w-4" />
              {uploadTailoredMut.isPending ? 'Uploading...' : 'Upload & Mark Submitted'}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Submission &amp; Resume History</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading resume history...</p>
          ) : history.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No resume versions linked to this application yet.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {history.map((item) => {
                const v = item.resume_version;
                if (!v) return null;
                return (
                  <li key={item.id} className="flex items-center justify-between py-3 gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <FileText className="h-4 w-4 text-secondary-foreground shrink-0" />
                        <span className="font-medium text-foreground">
                          {v.resume?.title ?? 'Resume'} — {v.version_label}
                        </span>
                        {item.is_submitted && (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-400">
                            <CheckCircle2 className="h-3 w-3" /> Submitted
                          </span>
                        )}
                        {!item.is_submitted && (
                          <span className="rounded border border-border bg-elevated px-2 py-0.5 text-xs capitalize text-secondary-foreground">
                            {item.purpose}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {v.file_name} •{' '}
                        {item.submitted_at
                          ? `Submitted ${format(new Date(item.submitted_at), 'dd MMM yyyy')}`
                          : `Linked ${format(new Date(item.created_at), 'dd MMM yyyy')}`}
                        {item.notes ? ` • ${item.notes}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => void openFile(v, false)}
                        aria-label="Preview resume"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => void openFile(v, true)}
                        aria-label="Download resume"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

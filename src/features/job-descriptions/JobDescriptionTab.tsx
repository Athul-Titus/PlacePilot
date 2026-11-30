import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Eye, FileText, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/AuthProvider';
import { useDebouncedAutosave } from '@/hooks/useDebouncedAutosave';
import { getJobDescription, upsertJobDescription } from '@/services/jobDescriptions';
import {
  deleteAttachment,
  getAttachmentSignedUrl,
  listAttachments,
  uploadAttachment,
  type AttachmentRecord,
} from '@/services/attachments';
import { RichTextEditor } from '@/components/forms/RichTextEditor';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export function JobDescriptionTab({ applicationId }: { applicationId: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: jd, isLoading } = useQuery({
    queryKey: ['job-description', applicationId],
    queryFn: () => getJobDescription(applicationId),
  });

  const { data: attachments = [] } = useQuery({
    queryKey: ['attachments', 'jd', applicationId, jd?.id],
    queryFn: () => listAttachments({ applicationId, jobDescriptionId: jd?.id }),
    enabled: Boolean(jd?.id),
  });

  const [fullDesc, setFullDesc] = useState('');
  const [requiredSkills, setRequiredSkills] = useState('');
  const [preferredSkills, setPreferredSkills] = useState('');
  const [responsibilities, setResponsibilities] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [eligibility, setEligibility] = useState('');
  const [experienceReq, setExperienceReq] = useState('');
  const [graduationBatch, setGraduationBatch] = useState('');

  useEffect(() => {
    if (!jd) return;
    setFullDesc(jd.full_description ?? '');
    setRequiredSkills(jd.required_skills ?? '');
    setPreferredSkills(jd.preferred_skills ?? '');
    setResponsibilities(jd.responsibilities ?? '');
    setQualifications(jd.qualifications ?? '');
    setEligibility(jd.eligibility ?? '');
    setExperienceReq(jd.experience_requirement ?? '');
    setGraduationBatch(jd.graduation_batch ?? '');
  }, [jd]);

  const { status, lastSavedAt, triggerSave } = useDebouncedAutosave<string>(async (html) => {
    if (!user) return;
    await upsertJobDescription(user.id, applicationId, { full_description: html });
    void qc.invalidateQueries({ queryKey: ['job-description', applicationId] });
  });

  const saveFields = useMutation({
    mutationFn: () =>
      upsertJobDescription(user!.id, applicationId, {
        required_skills: requiredSkills.trim() || null,
        preferred_skills: preferredSkills.trim() || null,
        responsibilities: responsibilities.trim() || null,
        qualifications: qualifications.trim() || null,
        eligibility: eligibility.trim() || null,
        experience_requirement: experienceReq.trim() || null,
        graduation_batch: graduationBatch.trim() || null,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['job-description', applicationId] });
      toast.success('Job description details saved');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Save failed'),
  });

  const uploadMut = useMutation({
    mutationFn: async (file: File) => {
      if (!user) throw new Error('Not signed in');
      const ensuredJd =
        jd ?? (await upsertJobDescription(user.id, applicationId, { full_description: fullDesc }));
      return uploadAttachment({
        userId: user.id,
        applicationId,
        jobDescriptionId: ensuredJd.id,
        file,
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['attachments', 'jd', applicationId] });
      toast.success('Attachment uploaded');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Upload failed'),
  });

  const handleOpenSigned = async (att: AttachmentRecord) => {
    try {
      const url = await getAttachmentSignedUrl(att.storage_path, 'attachments');
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not open file');
    }
  };

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading job description...</p>;
  }

  return (
    <div className="space-y-5">
      <RichTextEditor
        label="Complete Original Job Description"
        value={fullDesc}
        onChange={(html) => {
          setFullDesc(html);
          triggerSave(html);
        }}
        placeholder="Paste the complete original job description here. Autosaves automatically..."
        saveStatus={status}
        lastUpdated={lastSavedAt ?? jd?.updated_at}
        minHeightClass="min-h-[340px]"
      />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Structured JD Fields (Optional)</CardTitle>
          <Button
            size="sm"
            onClick={() => saveFields.mutate()}
            disabled={saveFields.isPending}
          >
            {saveFields.isPending ? 'Saving...' : 'Save Fields'}
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">Required Skills</label>
            <Input value={requiredSkills} onChange={(e) => setRequiredSkills(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">Preferred Skills</label>
            <Input value={preferredSkills} onChange={(e) => setPreferredSkills(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">
              Experience Requirement
            </label>
            <Input value={experienceReq} onChange={(e) => setExperienceReq(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">Graduation Batch</label>
            <Input value={graduationBatch} onChange={(e) => setGraduationBatch(e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-medium text-secondary-foreground">Eligibility</label>
            <Input value={eligibility} onChange={(e) => setEligibility(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">Responsibilities</label>
            <textarea
              rows={3}
              value={responsibilities}
              onChange={(e) => setResponsibilities(e.target.value)}
              className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">Qualifications</label>
            <textarea
              rows={3}
              value={qualifications}
              onChange={(e) => setQualifications(e.target.value)}
              className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>JD Attachments (PDF, DOCX, PNG, JPG)</CardTitle>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90">
            <Upload className="h-3.5 w-3.5" />
            <span>{uploadMut.isPending ? 'Uploading...' : 'Upload File'}</span>
            <input
              type="file"
              className="hidden"
              accept=".pdf,.docx,.png,.jpg,.jpeg,.webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadMut.mutate(file);
                e.target.value = '';
              }}
            />
          </label>
        </CardHeader>
        <CardContent>
          {attachments.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No JD attachments uploaded yet. Upload screenshots or PDFs to keep a permanent copy.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {attachments.map((att) => (
                <li key={att.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="h-4 w-4 text-secondary-foreground shrink-0" />
                    <span className="truncate text-foreground">{att.file_name}</span>
                    <span className="text-xs font-mono text-muted-foreground">
                      {(att.file_size / 1024).toFixed(0)} KB
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => void handleOpenSigned(att)}
                      aria-label="Preview or download"
                    >
                      {att.mime_type === 'application/pdf' || att.mime_type.startsWith('image/') ? (
                        <Eye className="h-3.5 w-3.5" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-red-400 hover:text-red-400"
                      onClick={async () => {
                        await deleteAttachment(att);
                        void qc.invalidateQueries({ queryKey: ['attachments', 'jd', applicationId] });
                        toast.success('Attachment deleted');
                      }}
                      aria-label="Delete attachment"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

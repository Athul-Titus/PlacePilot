import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APPLICATION_STATUSES, CAMPUS_TYPES } from '@/types/domain';
import { useAuth } from '@/features/auth/AuthProvider';
import { useApplications, useCreateApplication } from '@/hooks/useApplications';
import { getDefaultResumeVersionId, listAllResumeVersions } from '@/services/resumes';
import { findDuplicateApplications } from '@/utils/normalise';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { StatusBadge } from '@/components/common/StatusBadge';

const quickAddSchema = z.object({
  companyName: z.string().trim().min(1, 'Company name is required'),
  jobTitle: z.string().trim().min(1, 'Job role is required'),
  campusType: z.enum(CAMPUS_TYPES),
  jobUrl: z.string().trim().optional(),
  jobId: z.string().trim().optional(),
  appliedDate: z.string().optional(),
  status: z.enum(APPLICATION_STATUSES),
  resumeVersionId: z.string().optional(),
  fullDescription: z.string().optional(),
});

type QuickAddFormValues = z.infer<typeof quickAddSchema>;

interface QuickAddModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultCampusType?: 'on_campus' | 'off_campus';
}

export function QuickAddModal({
  open,
  onOpenChange,
  defaultCampusType = 'off_campus',
}: QuickAddModalProps) {
  const { user } = useAuth();
  const { data: existingApps = [] } = useApplications({ includeArchived: true });
  const { data: resumeVersions = [] } = useQuery({
    queryKey: ['resume-versions-all'],
    queryFn: listAllResumeVersions,
    enabled: open,
  });
  const { data: defaultResumeId } = useQuery({
    queryKey: ['default-resume-version', user?.id],
    queryFn: () => (user ? getDefaultResumeVersionId(user.id) : Promise.resolve(null)),
    enabled: Boolean(user) && open,
  });
  const createMutation = useCreateApplication();
  const [acknowledgeDuplicate, setAcknowledgeDuplicate] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<QuickAddFormValues>({
    resolver: zodResolver(quickAddSchema),
    defaultValues: {
      companyName: '',
      jobTitle: '',
      campusType: defaultCampusType,
      jobUrl: '',
      jobId: '',
      appliedDate: today,
      status: 'Applied',
      resumeVersionId: '',
      fullDescription: '',
    },
  });

  useEffect(() => {
    if (defaultResumeId) {
      setValue('resumeVersionId', defaultResumeId);
    }
  }, [defaultResumeId, setValue]);

  const watchedCompany = watch('companyName');
  const watchedRole = watch('jobTitle');
  const watchedJobId = watch('jobId');
  const watchedUrl = watch('jobUrl');

  const duplicates = useMemo(() => {
    if (!watchedCompany.trim() || !watchedRole.trim()) return [];
    return findDuplicateApplications(
      {
        companyName: watchedCompany,
        jobTitle: watchedRole,
        jobId: watchedJobId,
        jobUrl: watchedUrl,
      },
      existingApps,
    );
  }, [watchedCompany, watchedRole, watchedJobId, watchedUrl, existingApps]);

  const onSubmit = async (values: QuickAddFormValues) => {
    if (!user) return;
    if (duplicates.length > 0 && !acknowledgeDuplicate) {
      setAcknowledgeDuplicate(true);
      return;
    }

    await createMutation.mutateAsync({
      userId: user.id,
      companyName: values.companyName,
      jobTitle: values.jobTitle,
      campusType: values.campusType,
      jobUrl: values.jobUrl,
      jobId: values.jobId,
      appliedDate: values.appliedDate,
      status: values.status,
      resumeVersionId: values.resumeVersionId || null,
      fullDescription: values.fullDescription,
    });

    reset({
      companyName: '',
      jobTitle: '',
      campusType: defaultCampusType,
      jobUrl: '',
      jobId: '',
      appliedDate: today,
      status: 'Applied',
      fullDescription: '',
    });
    setAcknowledgeDuplicate(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Quick Add Application</DialogTitle>
          <DialogDescription>
            Record an application in under 30 seconds. Only Company and Job Role are required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="qa-company" className="text-xs font-medium text-secondary-foreground">
                Company Name <span className="text-red-400">*</span>
              </label>
              <Input
                id="qa-company"
                placeholder="e.g. Google, Razorpay"
                {...register('companyName')}
              />
              {errors.companyName && (
                <p className="text-xs text-red-400">{errors.companyName.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="qa-role" className="text-xs font-medium text-secondary-foreground">
                Job Role <span className="text-red-400">*</span>
              </label>
              <Input
                id="qa-role"
                placeholder="e.g. Software Engineer Intern"
                {...register('jobTitle')}
              />
              {errors.jobTitle && (
                <p className="text-xs text-red-400">{errors.jobTitle.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="qa-campus" className="text-xs font-medium text-secondary-foreground">
                Campus Type
              </label>
              <select
                id="qa-campus"
                {...register('campusType')}
                className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="off_campus">Off-Campus</option>
                <option value="on_campus">On-Campus</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="qa-date" className="text-xs font-medium text-secondary-foreground">
                Applied Date
              </label>
              <Input id="qa-date" type="date" {...register('appliedDate')} />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="qa-status" className="text-xs font-medium text-secondary-foreground">
                Status
              </label>
              <select
                id="qa-status"
                {...register('status')}
                className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="qa-url" className="text-xs font-medium text-secondary-foreground">
                Job Posting URL
              </label>
              <Input
                id="qa-url"
                type="url"
                placeholder="https://careers.example.com/job/123"
                {...register('jobUrl')}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="qa-jobid" className="text-xs font-medium text-secondary-foreground">
                Job ID (Optional)
              </label>
              <Input id="qa-jobid" placeholder="e.g. REQ-2026-042" {...register('jobId')} />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="qa-resume" className="text-xs font-medium text-secondary-foreground">
              Submitted Resume (Optional)
            </label>
            <select
              id="qa-resume"
              {...register('resumeVersionId')}
              className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">None selected</option>
              {resumeVersions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.resume?.title ?? 'Resume'} — {v.version_label} ({v.file_name})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="qa-jd" className="text-xs font-medium text-secondary-foreground">
              Full Job Description (Optional)
            </label>
            <textarea
              id="qa-jd"
              rows={4}
              placeholder="Paste the complete job description here so it's preserved even if the posting is removed..."
              {...register('fullDescription')}
              className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {duplicates.length > 0 && (
            <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
              <div className="flex items-start gap-2 text-amber-400 font-medium">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Potential duplicate detected ({duplicates.length}{' '}
                  {duplicates.length === 1 ? 'match' : 'matches'}). Review before saving:
                </span>
              </div>
              <ul className="mt-2 space-y-1.5">
                {duplicates.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between gap-2 rounded bg-card/60 px-2.5 py-1.5 border border-border"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-foreground">{d.company_name}</span>
                      <span className="text-secondary-foreground"> — {d.job_title}</span>
                      {d.job_id && (
                        <span className="ml-1.5 font-mono text-muted-foreground">({d.job_id})</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={d.status} />
                      <Link
                        to={`/applications/${d.id}`}
                        onClick={() => onOpenChange(false)}
                        className="inline-flex items-center gap-1 text-accent-accessible hover:underline"
                      >
                        Open <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
              <label className="mt-2.5 flex items-center gap-2 text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={acknowledgeDuplicate}
                  onChange={(e) => setAcknowledgeDuplicate(e.target.checked)}
                  className="rounded border-border"
                />
                <span>I want to create this as a separate application anyway</span>
              </label>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                isSubmitting ||
                createMutation.isPending ||
                (duplicates.length > 0 && !acknowledgeDuplicate)
              }
            >
              {createMutation.isPending ? 'Saving...' : 'Save Application'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

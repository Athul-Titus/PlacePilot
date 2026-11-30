import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { APPLICATION_STATUSES, PRIORITIES } from '@/types/domain';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCreateApplication } from '@/hooks/useApplications';
import { parseTnpNotice } from '@/utils/tnpParser';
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

const onCampusSchema = z.object({
  companyName: z.string().trim().min(1, 'Company name is required'),
  jobTitle: z.string().trim().min(1, 'Job role is required'),
  jobId: z.string().trim().optional(),
  salaryText: z.string().trim().optional(),
  stipendText: z.string().trim().optional(),
  employmentType: z.string().trim().optional(),
  location: z.string().trim().optional(),
  registrationDeadline: z.string().optional(),
  placementDriveDate: z.string().optional(),
  appliedDate: z.string().optional(),
  eligibility: z.string().trim().optional(),
  status: z.enum(APPLICATION_STATUSES),
  priority: z.enum(PRIORITIES),
  tnpNotice: z.string().optional(),
  fullDescription: z.string().optional(),
});

type OnCampusFormValues = z.infer<typeof onCampusSchema>;

interface OnCampusCreateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OnCampusCreateModal({ open, onOpenChange }: OnCampusCreateModalProps) {
  const { user } = useAuth();
  const createMutation = useCreateApplication();
  const today = new Date().toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<OnCampusFormValues>({
    resolver: zodResolver(onCampusSchema),
    defaultValues: {
      companyName: '',
      jobTitle: '',
      employmentType: 'Full-Time',
      appliedDate: today,
      status: 'Applied',
      priority: 'high',
      tnpNotice: '',
      fullDescription: '',
    },
  });

  const handleExtractFromTnp = () => {
    const raw = getValues('tnpNotice') ?? '';
    if (!raw.trim()) {
      toast.info('Paste a TNP notice message first.');
      return;
    }

    const parsed = parseTnpNotice(raw);
    let filled = 0;

    const applyIfFound = (field: keyof OnCampusFormValues, val: string | undefined) => {
      if (!val) return;
      setValue(field, val, { shouldDirty: true });
      filled++;
    };

    applyIfFound('companyName', parsed.companyName);
    applyIfFound('jobTitle', parsed.jobTitle);
    applyIfFound('salaryText', parsed.salaryText);
    applyIfFound('stipendText', parsed.stipendText);
    applyIfFound('employmentType', parsed.employmentType);
    applyIfFound('location', parsed.location);
    applyIfFound('eligibility', parsed.eligibility);
    applyIfFound('registrationDeadline', parsed.registrationDeadline);
    applyIfFound('placementDriveDate', parsed.placementDriveDate);

    if (filled > 0) {
      toast.success(`Extracted and autofilled ${filled} field${filled === 1 ? '' : 's'} from TNP notice`);
    } else {
      toast.info('No structured fields matched. You can still edit fields manually.');
    }
  };

  const onSubmit = async (values: OnCampusFormValues) => {
    if (!user) return;
    await createMutation.mutateAsync({
      userId: user.id,
      campusType: 'on_campus',
      companyName: values.companyName,
      jobTitle: values.jobTitle,
      jobId: values.jobId,
      salaryText: values.salaryText,
      stipendText: values.stipendText,
      employmentType: values.employmentType,
      location: values.location,
      registrationDeadline: values.registrationDeadline
        ? new Date(values.registrationDeadline).toISOString()
        : undefined,
      placementDriveDate: values.placementDriveDate
        ? new Date(values.placementDriveDate).toISOString()
        : undefined,
      appliedDate: values.appliedDate,
      eligibility: values.eligibility,
      status: values.status,
      priority: values.priority,
      tnpNotice: values.tnpNotice,
      fullDescription: values.fullDescription,
    });
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add On-Campus Placement Drive</DialogTitle>
          <DialogDescription>
            Paste the TNP notice to autofill details, or enter fields manually.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* TNP Notice Message + Autofill */}
          <div className="space-y-1.5 rounded-md border border-border bg-elevated/40 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="oc-tnp-notice" className="text-xs font-medium text-foreground">
                TNP Notice Message
              </label>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="h-7 gap-1.5 text-xs"
                onClick={handleExtractFromTnp}
              >
                <Sparkles className="h-3.5 w-3.5 text-accent-accessible" />
                Extract &amp; Autofill Details
              </Button>
            </div>
            <textarea
              id="oc-tnp-notice"
              rows={4}
              placeholder="Paste the full TNP announcement / WhatsApp / email notice here, then click Extract & Autofill Details..."
              {...register('tnpNotice')}
              className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">
                Company Name <span className="text-red-400">*</span>
              </label>
              <Input placeholder="e.g. Microsoft, Oracle" {...register('companyName')} />
              {errors.companyName && (
                <p className="text-xs text-red-400">{errors.companyName.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">
                Job Role <span className="text-red-400">*</span>
              </label>
              <Input placeholder="e.g. Software Engineer" {...register('jobTitle')} />
              {errors.jobTitle && (
                <p className="text-xs text-red-400">{errors.jobTitle.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">CTC / Package</label>
              <Input placeholder="e.g. 18 LPA" {...register('salaryText')} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">
                Internship Stipend
              </label>
              <Input placeholder="e.g. 50,000 / month" {...register('stipendText')} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">
                Employment Type
              </label>
              <Input placeholder="Full-Time / Intern + FTE" {...register('employmentType')} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">Location</label>
              <Input placeholder="e.g. Bengaluru" {...register('location')} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">Status</label>
              <select
                {...register('status')}
                className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm text-foreground"
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">Priority</label>
              <select
                {...register('priority')}
                className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm text-foreground capitalize"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">
                Registration Deadline
              </label>
              <Input type="datetime-local" {...register('registrationDeadline')} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">
                Placement Drive Date
              </label>
              <Input type="datetime-local" {...register('placementDriveDate')} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">Applied Date</label>
              <Input type="date" {...register('appliedDate')} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">
                Eligibility Criteria
              </label>
              <Input placeholder="e.g. CGPA >= 7.5, CSE/IT/ECE" {...register('eligibility')} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">
                Job ID (Optional)
              </label>
              <Input placeholder="Optional TNP Drive ID" {...register('jobId')} />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="oc-jd" className="text-xs font-medium text-secondary-foreground">
              Job Description
            </label>
            <textarea
              id="oc-jd"
              rows={4}
              placeholder="Paste the complete job description here..."
              {...register('fullDescription')}
              className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || createMutation.isPending}>
              {createMutation.isPending ? 'Creating...' : 'Create On-Campus Drive'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

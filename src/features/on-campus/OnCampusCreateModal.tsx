import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { APPLICATION_STATUSES, PRIORITIES } from '@/types/domain';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCreateApplication } from '@/hooks/useApplications';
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
  registrationDate: z.string().optional(),
  registrationDeadline: z.string().optional(),
  placementDriveDate: z.string().optional(),
  appliedDate: z.string().optional(),
  eligibility: z.string().trim().optional(),
  registrationUrl: z.string().trim().optional(),
  coordinatorInfo: z.string().trim().optional(),
  status: z.enum(APPLICATION_STATUSES),
  priority: z.enum(PRIORITIES),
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
      fullDescription: '',
    },
  });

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
      registrationDate: values.registrationDate,
      registrationDeadline: values.registrationDeadline
        ? new Date(values.registrationDeadline).toISOString()
        : undefined,
      placementDriveDate: values.placementDriveDate
        ? new Date(values.placementDriveDate).toISOString()
        : undefined,
      appliedDate: values.appliedDate,
      eligibility: values.eligibility,
      registrationUrl: values.registrationUrl,
      coordinatorInfo: values.coordinatorInfo,
      status: values.status,
      priority: values.priority,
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
            Record a college TNP drive. Only Company and Job Role are required; other fields can be
            filled as announced.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
                Registration URL
              </label>
              <Input type="url" placeholder="https://tnp.college.edu/..." {...register('registrationUrl')} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">
                Job ID (Optional)
              </label>
              <Input placeholder="Optional TNP Drive ID" {...register('jobId')} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">
                Placement Coordinator
              </label>
              <Input placeholder="Name / Contact (Optional)" {...register('coordinatorInfo')} />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">
              Job Description / TNP Notice
            </label>
            <textarea
              rows={4}
              placeholder="Paste the complete job description..."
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

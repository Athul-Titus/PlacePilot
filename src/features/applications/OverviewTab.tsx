import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PRIORITIES, WORK_MODES } from '@/types/domain';
import type { ApplicationWithRelations } from '@/types/models';
import { useUpdateApplication } from '@/hooks/useApplications';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

const overviewSchema = z.object({
  job_title: z.string().trim().min(1, 'Job title is required'),
  job_id: z.string().optional(),
  employment_type: z.string().optional(),
  application_source: z.string().optional(),
  job_url: z.string().optional(),
  applied_date: z.string().optional(),
  application_deadline: z.string().optional(),
  location: z.string().optional(),
  work_mode: z.string().optional(),
  salary_text: z.string().optional(),
  stipend_text: z.string().optional(),
  priority: z.enum(PRIORITIES),
  follow_up_date: z.string().optional(),
  recruiter_name: z.string().optional(),
  recruiter_email: z.string().optional(),
  recruiter_contact: z.string().optional(),
  confirmation_number: z.string().optional(),
  general_notes: z.string().optional(),
});

type OverviewFormValues = z.infer<typeof overviewSchema>;

export function OverviewTab({ application }: { application: ApplicationWithRelations }) {
  const updateMutation = useUpdateApplication(application.id);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<OverviewFormValues>({
    resolver: zodResolver(overviewSchema),
    defaultValues: {
      job_title: application.job_title,
      job_id: application.job_id ?? '',
      employment_type: application.employment_type ?? '',
      application_source: application.application_source ?? '',
      job_url: application.job_url ?? '',
      applied_date: application.applied_date ?? '',
      application_deadline: application.application_deadline
        ? application.application_deadline.slice(0, 16)
        : '',
      location: application.location ?? '',
      work_mode: application.work_mode ?? '',
      salary_text: application.salary_text ?? '',
      stipend_text: application.stipend_text ?? '',
      priority: application.priority,
      follow_up_date: application.follow_up_date ?? '',
      recruiter_name: application.recruiter_name ?? '',
      recruiter_email: application.recruiter_email ?? '',
      recruiter_contact: application.recruiter_contact ?? '',
      confirmation_number: application.confirmation_number ?? '',
      general_notes: application.general_notes ?? '',
    },
  });

  useEffect(() => {
    reset({
      job_title: application.job_title,
      job_id: application.job_id ?? '',
      employment_type: application.employment_type ?? '',
      application_source: application.application_source ?? '',
      job_url: application.job_url ?? '',
      applied_date: application.applied_date ?? '',
      application_deadline: application.application_deadline
        ? application.application_deadline.slice(0, 16)
        : '',
      location: application.location ?? '',
      work_mode: application.work_mode ?? '',
      salary_text: application.salary_text ?? '',
      stipend_text: application.stipend_text ?? '',
      priority: application.priority,
      follow_up_date: application.follow_up_date ?? '',
      recruiter_name: application.recruiter_name ?? '',
      recruiter_email: application.recruiter_email ?? '',
      recruiter_contact: application.recruiter_contact ?? '',
      confirmation_number: application.confirmation_number ?? '',
      general_notes: application.general_notes ?? '',
    });
  }, [application, reset]);

  const onSubmit = async (values: OverviewFormValues) => {
    await updateMutation.mutateAsync({
      job_title: values.job_title,
      job_id: values.job_id?.trim() || null,
      employment_type: values.employment_type?.trim() || null,
      application_source: values.application_source?.trim() || null,
      job_url: values.job_url?.trim() || null,
      applied_date: values.applied_date || null,
      application_deadline: values.application_deadline
        ? new Date(values.application_deadline).toISOString()
        : null,
      location: values.location?.trim() || null,
      work_mode: (values.work_mode || null) as ApplicationWithRelations['work_mode'],
      salary_text: values.salary_text?.trim() || null,
      stipend_text: values.stipend_text?.trim() || null,
      priority: values.priority,
      follow_up_date: values.follow_up_date || null,
      recruiter_name: values.recruiter_name?.trim() || null,
      recruiter_email: values.recruiter_email?.trim() || null,
      recruiter_contact: values.recruiter_contact?.trim() || null,
      confirmation_number: values.confirmation_number?.trim() || null,
      general_notes: values.general_notes?.trim() || null,
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Application Details</CardTitle>
          <Button type="submit" size="sm" disabled={!isDirty || updateMutation.isPending}>
            {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">Job Title *</label>
            <Input {...register('job_title')} />
            {errors.job_title && (
              <p className="text-xs text-red-400">{errors.job_title.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">Job ID</label>
            <Input {...register('job_id')} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">Priority</label>
            <select
              {...register('priority')}
              className="flex h-9 w-full rounded-md border border-border bg-background px-3 text-sm capitalize"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">
              Employment Type
            </label>
            <Input placeholder="Full-Time / Intern" {...register('employment_type')} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">
              Application Source
            </label>
            <Input placeholder="LinkedIn, Careers, TNP..." {...register('application_source')} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">Work Mode</label>
            <select
              {...register('work_mode')}
              className="flex h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
            >
              <option value="">Not specified</option>
              {WORK_MODES.map((m) => (
                <option key={m} value={m}>
                  {m.replace('_', '-')}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">Location</label>
            <Input {...register('location')} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">
              Salary / Package
            </label>
            <Input {...register('salary_text')} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">Stipend</label>
            <Input {...register('stipend_text')} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">Applied Date</label>
            <Input type="date" {...register('applied_date')} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">
              Follow-up Date
            </label>
            <Input type="date" {...register('follow_up_date')} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">
              Application Deadline
            </label>
            <Input type="datetime-local" {...register('application_deadline')} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-medium text-secondary-foreground">
              Job Posting URL
            </label>
            <Input type="url" {...register('job_url')} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">
              Confirmation #
            </label>
            <Input {...register('confirmation_number')} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recruiter &amp; General Notes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">
                Recruiter / Coordinator Name
              </label>
              <Input {...register('recruiter_name')} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">
                Recruiter Email
              </label>
              <Input type="email" {...register('recruiter_email')} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-secondary-foreground">
                Contact / Phone
              </label>
              <Input {...register('recruiter_contact')} />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">General Notes</label>
            <textarea
              rows={4}
              {...register('general_notes')}
              className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </CardContent>
      </Card>
    </form>
  );
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { ApplicationStatus } from '@/types/domain';
import {
  archiveApplication,
  changeApplicationStatus,
  createApplication,
  getApplicationById,
  listApplications,
  restoreArchivedApplication,
  softDeleteApplication,
  toggleFavouriteApplication,
  updateApplication,
  type CreateApplicationInput,
  type ListApplicationsParams,
} from '@/services/applications';
import type { Application } from '@/types/models';

export const applicationKeys = {
  all: ['applications'] as const,
  list: (params: ListApplicationsParams) => ['applications', 'list', params] as const,
  detail: (id: string) => ['applications', 'detail', id] as const,
};

export function useApplications(params: ListApplicationsParams = {}) {
  return useQuery({
    queryKey: applicationKeys.list(params),
    queryFn: () => listApplications(params),
  });
}

export function useApplication(id: string | undefined) {
  return useQuery({
    queryKey: applicationKeys.detail(id ?? ''),
    queryFn: () => (id ? getApplicationById(id) : Promise.resolve(null)),
    enabled: Boolean(id),
  });
}

export function useCreateApplication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateApplicationInput) => createApplication(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: applicationKeys.all });
      toast.success('Application saved');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to create application');
    },
  });
}

export function useUpdateApplication(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (updates: Partial<Application>) => updateApplication(id, updates),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: applicationKeys.all });
      toast.success('Application updated');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update application');
    },
  });
}

export function useChangeApplicationStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      note,
    }: {
      id: string;
      status: ApplicationStatus;
      note?: string;
    }) => changeApplicationStatus(id, status, note),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: applicationKeys.all });
      toast.success('Status updated');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update status');
    },
  });
}

export function useToggleFavourite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isFavourite }: { id: string; isFavourite: boolean }) =>
      toggleFavouriteApplication(id, isFavourite),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: applicationKeys.all });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update favourite');
    },
  });
}

export function useArchiveApplication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, userId, restore }: { id: string; userId: string; restore?: boolean }) =>
      restore ? restoreArchivedApplication(id, userId) : archiveApplication(id, userId),
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({ queryKey: applicationKeys.all });
      toast.success(vars.restore ? 'Application restored' : 'Application archived');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Archive operation failed');
    },
  });
}

export function useSoftDeleteApplication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => softDeleteApplication(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: applicationKeys.all });
      toast.success('Application moved to Trash');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to delete application');
    },
  });
}

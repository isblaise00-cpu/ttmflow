'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/lib/api';

const deliverableApi = {
  list: (projectId: string) =>
    api.get(`/projects/${projectId}/deliverables`).then((r) => r.data.data),
  get: (id: string) =>
    api.get(`/deliverables/${id}`).then((r) => r.data.data),
  create: (projectId: string, data: Record<string, unknown>) =>
    api.post(`/projects/${projectId}/deliverables`, data).then((r) => r.data.data),
  update: (id: string, data: Record<string, unknown>) =>
    api.patch(`/deliverables/${id}`, data).then((r) => r.data.data),
  submit: (id: string) =>
    api.post(`/deliverables/${id}/submit`).then((r) => r.data.data),
  versions: (id: string) =>
    api.get(`/deliverables/${id}/versions`).then((r) => r.data.data),
  remove: (id: string) =>
    api.delete(`/deliverables/${id}`).then((r) => r.data.data),
};

export function useDeliverables(projectId: string) {
  return useQuery({
    queryKey: ['deliverables', projectId],
    queryFn: () => deliverableApi.list(projectId),
    enabled: !!projectId,
  });
}

export function useDeliverable(id: string) {
  return useQuery({
    queryKey: ['deliverable', id],
    queryFn: () => deliverableApi.get(id),
    enabled: !!id,
  });
}

export function useDeliverableVersions(id: string) {
  return useQuery({
    queryKey: ['deliverable-versions', id],
    queryFn: () => deliverableApi.versions(id),
    enabled: !!id,
  });
}

export function useCreateDeliverable(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => deliverableApi.create(projectId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deliverables', projectId] });
      toast.success('Livrable créé avec succès !');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la création'),
  });
}

export function useUpdateDeliverable(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => deliverableApi.update(id, data),
    onSuccess: (_, __, context) => {
      qc.invalidateQueries({ queryKey: ['deliverable', id] });
      // Invalider la liste parente si projectId connu via context
      const projectId = (context as { projectId?: string } | undefined)?.projectId;
      if (projectId) qc.invalidateQueries({ queryKey: ['deliverables', projectId] });
      toast.success('Livrable mis à jour');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la mise à jour'),
  });
}

export function useSubmitDeliverable(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => deliverableApi.submit(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deliverable', id] });
      qc.invalidateQueries({ queryKey: ['deliverables'] });
      toast.success('Livrable soumis !');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la soumission'),
  });
}

export function useDeleteDeliverable(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deliverableApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deliverables', projectId] });
      toast.success('Livrable supprimé');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la suppression'),
  });
}

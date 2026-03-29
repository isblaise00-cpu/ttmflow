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
  update: (projectId: string, id: string, data: Record<string, unknown>) =>
    api.patch(`/projects/${projectId}/deliverables/${id}`, data).then((r) => r.data.data),
  submit: (projectId: string, id: string) =>
    api.post(`/projects/${projectId}/deliverables/${id}/submit`).then((r) => r.data.data),
  versions: (projectId: string, id: string) =>
    api.get(`/projects/${projectId}/deliverables/${id}/versions`).then((r) => r.data.data),
  remove: (projectId: string, id: string) =>
    api.delete(`/projects/${projectId}/deliverables/${id}`).then((r) => r.data.data),
  uploadFile: (projectId: string, id: string, formData: FormData) =>
    api.post(`/projects/${projectId}/deliverables/${id}/files`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data.data),
  deleteFile: (projectId: string, deliverableId: string, fileId: string) =>
    api.delete(`/projects/${projectId}/deliverables/${deliverableId}/files/${fileId}`).then((r) => r.data.data),
};

export function useDeliverables(projectId: string) {
  return useQuery({
    queryKey: ['deliverables', projectId],
    queryFn: () => deliverableApi.list(projectId),
    enabled: !!projectId,
  });
}

export function useDeliverable(projectId: string, id: string) {
  return useQuery({
    queryKey: ['deliverable', projectId, id],
    queryFn: () => deliverableApi.get(id),
    enabled: !!id,
  });
}

export function useDeliverableVersions(projectId: string, id: string) {
  return useQuery({
    queryKey: ['deliverable-versions', projectId, id],
    queryFn: () => deliverableApi.versions(projectId, id),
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

export function useUpdateDeliverable(projectId: string, id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => deliverableApi.update(projectId, id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deliverables', projectId] });
      toast.success('Livrable mis à jour');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la mise à jour'),
  });
}

export function useSubmitDeliverable(projectId: string, id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => deliverableApi.submit(projectId, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deliverables', projectId] });
      toast.success('Livrable soumis au comité !');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la soumission'),
  });
}

export function useDeleteDeliverable(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deliverableApi.remove(projectId, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deliverables', projectId] });
      toast.success('Livrable supprimé');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la suppression'),
  });
}

export function useUploadDeliverableFile(projectId: string, deliverableId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return deliverableApi.uploadFile(projectId, deliverableId, formData);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deliverables', projectId] });
      toast.success('Fichier joint avec succès !');
    },
    onError: (err: Error) => toast.error(err.message || "Erreur lors de l'upload"),
  });
}

export function useDeleteDeliverableFile(projectId: string, deliverableId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (fileId: string) => deliverableApi.deleteFile(projectId, deliverableId, fileId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deliverables', projectId] });
      toast.success('Fichier supprimé');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la suppression'),
  });
}

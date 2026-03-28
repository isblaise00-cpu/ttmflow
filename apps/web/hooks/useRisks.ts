'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/lib/api';

const riskApi = {
  list: (projectId: string) =>
    api.get(`/projects/${projectId}/risks`).then((r) => r.data.data),
  get: (id: string) =>
    api.get(`/risks/${id}`).then((r) => r.data.data),
  create: (projectId: string, data: Record<string, unknown>) =>
    api.post(`/projects/${projectId}/risks`, data).then((r) => r.data.data),
  update: (id: string, data: Record<string, unknown>) =>
    api.patch(`/risks/${id}`, data).then((r) => r.data.data),
  remove: (id: string) =>
    api.delete(`/risks/${id}`).then((r) => r.data.data),
};

export function useRisks(projectId: string) {
  return useQuery({
    queryKey: ['risks', projectId],
    queryFn: () => riskApi.list(projectId),
    enabled: !!projectId,
  });
}

export function useRisk(id: string) {
  return useQuery({
    queryKey: ['risk', id],
    queryFn: () => riskApi.get(id),
    enabled: !!id,
  });
}

export function useCreateRisk(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => riskApi.create(projectId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['risks', projectId] });
      toast.success('Risque ajouté avec succès !');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la création'),
  });
}

export function useUpdateRisk(id: string, projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => riskApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['risk', id] });
      qc.invalidateQueries({ queryKey: ['risks', projectId] });
      toast.success('Risque mis à jour');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la mise à jour'),
  });
}

export function useDeleteRisk(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => riskApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['risks', projectId] });
      toast.success('Risque supprimé');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la suppression'),
  });
}

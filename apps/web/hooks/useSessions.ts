'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/lib/api';

const sessionApi = {
  list: () =>
    api.get('/sessions').then((r) => r.data.data),
  get: (id: string) =>
    api.get(`/sessions/${id}`).then((r) => r.data.data),
  create: (data: Record<string, unknown>) =>
    api.post('/sessions', data).then((r) => r.data.data),
  start: (id: string) =>
    api.post(`/sessions/${id}/start`).then((r) => r.data.data),
  end: (id: string) =>
    api.post(`/sessions/${id}/end`).then((r) => r.data.data),
  update: (id: string, data: Record<string, unknown>) =>
    api.patch(`/sessions/${id}`, data).then((r) => r.data.data),
  remove: (id: string) =>
    api.delete(`/sessions/${id}`).then((r) => r.data.data),
};

export function useSessions() {
  return useQuery({
    queryKey: ['sessions'],
    queryFn: () => sessionApi.list(),
  });
}

export function useSession(id: string) {
  return useQuery({
    queryKey: ['session', id],
    queryFn: () => sessionApi.get(id),
    enabled: !!id,
  });
}

export function useCreateSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => sessionApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sessions'] });
      toast.success('Session planifiée avec succès !');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la création'),
  });
}

export function useUpdateSession(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => sessionApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['session', id] });
      qc.invalidateQueries({ queryKey: ['sessions'] });
      toast.success('Session mise à jour');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la mise à jour'),
  });
}

export function useStartSession(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => sessionApi.start(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['session', id] });
      qc.invalidateQueries({ queryKey: ['sessions'] });
      toast.success('Session démarrée !');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors du démarrage'),
  });
}

export function useEndSession(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => sessionApi.end(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['session', id] });
      qc.invalidateQueries({ queryKey: ['sessions'] });
      toast.success('Session terminée');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la clôture'),
  });
}

export function useDeleteSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => sessionApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sessions'] });
      toast.success('Session supprimée');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la suppression'),
  });
}

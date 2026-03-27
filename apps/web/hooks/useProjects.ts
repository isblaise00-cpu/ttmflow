'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { projectsApi } from '@/lib/api';

export function useProjects(filters?: Record<string, unknown>) {
  return useQuery({
    queryKey: ['projects', filters],
    queryFn: () => projectsApi.list(filters),
  });
}

export function useProject(id: string) {
  return useQuery({
    queryKey: ['project', id],
    queryFn: () => projectsApi.get(id),
    enabled: !!id,
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: projectsApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Projet créé avec succès !');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la création'),
  });
}

export function useUpdateProject(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => projectsApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', id] });
      qc.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Projet mis à jour');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la mise à jour'),
  });
}

export function useSubmitProject(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => projectsApi.submit(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', id] });
      qc.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Projet soumis au comité !');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors de la soumission'),
  });
}

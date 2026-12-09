'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { votesApi } from '@/lib/api';

export function useVotes(milestoneId: string) {
  return useQuery({
    queryKey: ['votes', milestoneId],
    queryFn: () => votesApi.list(milestoneId),
    enabled: !!milestoneId,
  });
}

export function useVoteSummary(milestoneId: string) {
  return useQuery({
    queryKey: ['vote-summary', milestoneId],
    queryFn: () => votesApi.summary(milestoneId),
    enabled: !!milestoneId,
    refetchInterval: 5000, // Rafraîchissement automatique toutes les 5s pendant une session
  });
}

export function useCastVote(milestoneId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { decision: string; comment?: string }) =>
      votesApi.cast(milestoneId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['votes', milestoneId] });
      qc.invalidateQueries({ queryKey: ['vote-summary', milestoneId] });
      // Invalider projet (singular) ET liste — un GO change le statut du projet en base
      qc.invalidateQueries({ queryKey: ['project'] });
      qc.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Vote enregistré !');
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur lors du vote'),
  });
}

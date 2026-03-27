'use client';

import { useVoteSummary } from '@/hooks/useVoting';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { cn } from '@/lib/utils';

export function VoteResults({ milestoneId }: { milestoneId: string }) {
  const { data: summary, isLoading } = useVoteSummary(milestoneId);

  if (isLoading) return <LoadingSpinner />;
  if (!summary) return null;

  const total = summary.total || 0;

  return (
    <div className="space-y-3">
      {/* Quorum */}
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-600">Quorum</span>
        <span className={cn('font-medium', summary.quorumReached ? 'text-green-600' : 'text-orange-600')}>
          {summary.total}/{summary.quorumNeeded} {summary.quorumReached ? '✓ Atteint' : '— En attente'}
        </span>
      </div>

      {/* Barres de vote */}
      {[
        { key: 'go', label: 'GO', count: summary.go, color: 'bg-green-500' },
        { key: 'nogo', label: 'NO GO', count: summary.nogo, color: 'bg-red-500' },
        { key: 'inputs', label: 'INPUTS', count: summary.inputs, color: 'bg-orange-400' },
      ].map(({ key, label, count, color }) => (
        <div key={key}>
          <div className="flex justify-between text-xs text-slate-600 mb-1">
            <span className="font-medium">{label}</span>
            <span>{count} vote{count > 1 ? 's' : ''}</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={cn('h-full rounded-full transition-all', color)}
              style={{ width: total > 0 ? `${(count / total) * 100}%` : '0%' }}
            />
          </div>
        </div>
      ))}

      {/* Décision actuelle */}
      {summary.quorumReached && summary.currentDecision && (
        <div className={cn(
          'mt-4 p-3 rounded-lg text-center font-bold text-sm',
          summary.currentDecision === 'GO' && 'bg-green-50 text-green-700',
          summary.currentDecision === 'NOGO' && 'bg-red-50 text-red-700',
          summary.currentDecision === 'INPUTS' && 'bg-orange-50 text-orange-700',
        )}>
          Décision : {summary.currentDecision === 'NOGO' ? 'NO GO' : summary.currentDecision}
        </div>
      )}
    </div>
  );
}

'use client';

import { Check, Clock, Circle, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { COMMITTEE_LABELS } from '@/lib/constants';
import type { Milestone } from '@ttmflow/shared';

const MILESTONE_LABELS: Record<string, string> = {
  T_MINUS_1: 'T-1', T0: 'T0', T1: 'T1', T2: 'T2', T3: 'T3', T3C: 'T3C', T4: 'T4',
};

function getMilestoneIcon(status: string) {
  if (status === 'VALIDATED') return <Check size={12} className="text-white" />;
  if (['SUBMITTED_TO_COMMITTEE', 'IN_SESSION'].includes(status))
    return <Clock size={12} className="text-white" />;
  return <Circle size={12} className="text-white" />;
}

function getMilestoneColor(status: string) {
  if (status === 'VALIDATED') return 'bg-green-500 border-green-500';
  if (['SUBMITTED_TO_COMMITTEE', 'IN_SESSION'].includes(status))
    return 'bg-[#2E75B6] border-[#2E75B6]';
  if (status === 'REJECTED') return 'bg-red-500 border-red-500';
  if (status === 'INPUTS_REQUESTED') return 'bg-orange-500 border-orange-500';
  return 'bg-slate-200 border-slate-200';
}

export function MilestoneTimeline({ milestones }: { milestones: Milestone[] }) {
  return (
    <div className="flex items-start gap-0 overflow-x-auto pb-2">
      {milestones.map((m, i) => (
        <div key={m.id} className="flex items-center">
          {/* Étape */}
          <div className="flex flex-col items-center min-w-[80px]">
            <div
              className={cn(
                'w-8 h-8 rounded-full border-2 flex items-center justify-center',
                getMilestoneColor(m.status),
              )}
            >
              {getMilestoneIcon(m.status)}
            </div>
            <span className="text-xs font-bold text-slate-700 mt-1">
              {MILESTONE_LABELS[m.code] || m.code}
            </span>
            <span className="text-[10px] text-slate-400 text-center leading-tight mt-0.5 max-w-[72px]">
              {COMMITTEE_LABELS[m.committeeType]?.replace('Comité ', '') || m.committeeType}
            </span>
          </div>
          {/* Connecteur */}
          {i < milestones.length - 1 && (
            <div className="w-8 h-0.5 bg-slate-200 mb-6 flex-shrink-0" />
          )}
        </div>
      ))}
    </div>
  );
}

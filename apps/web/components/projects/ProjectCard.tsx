'use client';

import Link from 'next/link';
import { Calendar, CalendarDays } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge, PriorityBadge } from '@/components/common/StatusBadge';
import { TRACK_LABELS, MODEL_LABELS } from '@/lib/constants';
import { formatDate, getInitials } from '@/lib/utils';
import type { Project } from '@ttmflow/shared';

const MILESTONE_LABELS_MAP: Record<string, string> = {
  T_MINUS_1: 'T-1', T0: 'T0', T1: 'T1', T2: 'T2', T3: 'T3', T3C: 'T3C', T4: 'T4',
};

export function ProjectCard({
  project,
  onScheduleSession,
}: {
  project: Project;
  onScheduleSession?: (project: Project) => void;
}) {
  return (
    <div className="relative group/wrap">
      {onScheduleSession && (
        <button
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); onScheduleSession(project); }}
          title="Fixer une TTM Live Session"
          className="absolute top-2 right-2 z-10 flex items-center gap-1 px-2 py-1 rounded-lg bg-[#2E75B6] text-white text-[10px] font-semibold shadow hover:bg-[#1B3A5C] transition-colors opacity-0 group-hover/wrap:opacity-100"
        >
          <CalendarDays size={11} />
          Session Live
        </button>
      )}
    <Link href={`/dashboard/projects/${project.id}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer group">
        <CardContent className="p-5">
          {/* En-tête */}
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-slate-800 truncate group-hover:text-[#2E75B6] transition-colors">
                {project.name}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {MODEL_LABELS[project.model]} · {TRACK_LABELS[project.trackOption]}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <PriorityBadge priority={project.priority} />
              <StatusBadge status={project.status} />
            </div>
          </div>

          {/* Barre de progression */}
          <div className="mb-3">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Avancement</span>
              <span className="font-medium text-slate-700">{project.progress}%</span>
            </div>
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#2E75B6] rounded-full transition-all"
                style={{ width: `${project.progress}%` }}
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-[#2E75B6]/10 flex items-center justify-center text-[#2E75B6] text-[10px] font-bold">
                {getInitials(project.owner.fullName)}
              </div>
              <span className="text-xs text-slate-500">{project.owner.fullName}</span>
            </div>
            <div className="flex items-center gap-3">
              {project.estimatedEndDate && (
                <div className="flex items-center gap-1 text-xs text-slate-400">
                  <Calendar size={11} />
                  {formatDate(project.estimatedEndDate)}
                </div>
              )}
              <span className="text-xs font-medium text-[#2E75B6] bg-blue-50 px-2 py-0.5 rounded-full">
                {MILESTONE_LABELS_MAP[project.currentMilestone] || project.currentMilestone}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
    </div>
  );
}

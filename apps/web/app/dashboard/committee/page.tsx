'use client';

import { Header } from '@/components/layout/Header';
import { useProjects } from '@/hooks/useProjects';
import { useAuthStore } from '@/stores/authStore';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EmptyState } from '@/components/common/EmptyState';
import { formatDate } from '@/lib/utils';
import { COMMITTEE_LABELS, MODEL_LABELS } from '@/lib/constants';
import Link from 'next/link';
import { ArrowRight, CheckSquare } from 'lucide-react';
import type { Project } from '@ttmflow/shared';

export default function CommitteePage() {
  const { user } = useAuthStore();
  // Les membres de comité voient tous les projets soumis
  const { data, isLoading } = useProjects({ status: 'SUBMITTED_TO_COMMITTEE' });

  const projects: Project[] = data?.data || [];

  const MILESTONE_LABELS: Record<string, string> = {
    T_MINUS_1: 'T-1', T0: 'T0', T1: 'T1', T2: 'T2', T3: 'T3', T3C: 'T3C', T4: 'T4',
  };

  return (
    <>
      <Header
        title="Espace Comité"
        subtitle="Projets en attente de décision"
      />

      <div className="flex-1 p-6">
        {isLoading ? (
          <LoadingSpinner />
        ) : projects.length === 0 ? (
          <EmptyState
            title="Aucun projet à examiner"
            description="Il n'y a actuellement aucun projet soumis à votre comité."
            icon={<CheckSquare size={48} />}
          />
        ) : (
          <div className="space-y-3">
            {projects.map((project) => {
              const activeMilestone = project.milestones?.find(
                (m) => m.code === project.currentMilestone,
              );
              return (
                <Link key={project.id} href={`/dashboard/projects/${project.id}`}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer group">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-1">
                            <span className="text-xs font-bold text-[#2E75B6] bg-blue-50 px-2 py-0.5 rounded-full">
                              {MILESTONE_LABELS[project.currentMilestone]}
                            </span>
                            <StatusBadge status={project.status} />
                          </div>
                          <h3 className="font-semibold text-slate-800 group-hover:text-[#2E75B6] transition-colors">
                            {project.name}
                          </h3>
                          <p className="text-sm text-slate-500 mt-0.5">
                            {MODEL_LABELS[project.model]} · Par {project.owner.fullName}
                          </p>
                        </div>

                        <div className="text-right flex-shrink-0 flex items-center gap-4">
                          {activeMilestone && (
                            <div className="hidden sm:block">
                              <p className="text-xs text-slate-400">Comité responsable</p>
                              <p className="text-sm font-medium text-slate-700">
                                {COMMITTEE_LABELS[activeMilestone.committeeType]}
                              </p>
                            </div>
                          )}
                          {project.updatedAt && (
                            <div className="hidden md:block">
                              <p className="text-xs text-slate-400">Soumis le</p>
                              <p className="text-sm text-slate-600">{formatDate(project.updatedAt)}</p>
                            </div>
                          )}
                          <ArrowRight size={16} className="text-slate-400 group-hover:text-[#2E75B6] transition-colors" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

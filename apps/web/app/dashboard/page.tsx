'use client';

import { useProjects } from '@/hooks/useProjects';
import { useAuthStore } from '@/stores/authStore';
import { Header } from '@/components/layout/Header';
import { StatsCards } from '@/components/dashboard/StatsCards';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { Button } from '@/components/ui/button';
import { FolderKanban, TrendingUp, CheckCircle, Clock, Plus } from 'lucide-react';
import Link from 'next/link';
import type { Project } from '@ttmflow/shared';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { data, isLoading } = useProjects();

  const projects: Project[] = data?.data || [];
  const total = data?.total || 0;

  const validated = projects.filter((p) => p.status === 'VALIDATED').length;
  const inProgress = projects.filter((p) =>
    ['SUBMITTED_TO_COMMITTEE', 'IN_SESSION', 'AWAITING_DOCUMENTATION'].includes(p.status),
  ).length;
  const avgProgress =
    projects.length > 0
      ? Math.round(projects.reduce((acc, p) => acc + p.progress, 0) / projects.length)
      : 0;

  const stats = [
    { label: 'Total projets', value: total, icon: FolderKanban, color: 'bg-[#2E75B6]', sub: 'Tous statuts' },
    { label: 'En cours', value: inProgress, icon: Clock, color: 'bg-orange-500', sub: 'Soumis / en session' },
    { label: 'Validés', value: validated, icon: CheckCircle, color: 'bg-green-600', sub: 'TTM atteint' },
    { label: 'Avancement moyen', value: `${avgProgress}%`, icon: TrendingUp, color: 'bg-purple-500', sub: 'Sur tous les projets' },
  ];

  return (
    <>
      <Header
        title={`Bonjour, ${user?.firstName} 👋`}
        subtitle="Vue d'ensemble de vos projets TTM"
        actions={
          user?.role === 'OWNER' || user?.role === 'ADMIN' ? (
            <Link href="/dashboard/projects/new">
              <Button size="sm">
                <Plus size={14} />
                Nouveau projet
              </Button>
            </Link>
          ) : undefined
        }
      />

      <div className="flex-1 p-6 space-y-6">
        <StatsCards stats={stats} />

        {/* Projets récents */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-700">Projets récents</h2>
            <Link href="/dashboard/projects" className="text-sm text-[#2E75B6] hover:underline">
              Voir tout
            </Link>
          </div>

          {isLoading ? (
            <LoadingSpinner />
          ) : projects.length === 0 ? (
            <EmptyState
              title="Aucun projet pour l'instant"
              description="Créez votre premier projet TTM pour commencer."
              actionLabel="Créer un projet"
              onAction={() => window.location.href = '/dashboard/projects/new'}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {projects.slice(0, 6).map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

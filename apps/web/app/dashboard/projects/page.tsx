'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useProjects } from '@/hooks/useProjects';
import { useAuthStore } from '@/stores/authStore';
import { Header } from '@/components/layout/Header';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { ScheduleSessionModal } from '@/components/sessions/ScheduleSessionModal';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import type { Project } from '@ttmflow/shared';

const STATUS_OPTIONS = [
  { value: '', label: 'Tous les statuts' },
  { value: 'DRAFT', label: 'Brouillon' },
  { value: 'AWAITING_DOCUMENTATION', label: 'En attente de docs' },
  { value: 'SUBMITTED_TO_COMMITTEE', label: 'Soumis au comité' },
  { value: 'IN_SESSION', label: 'En session' },
  { value: 'VALIDATED', label: 'Validé' },
  { value: 'REJECTED', label: 'Rejeté' },
  { value: 'INPUTS_REQUESTED', label: 'Inputs demandés' },
];

const MODEL_OPTIONS = [
  { value: '', label: 'Tous les modèles' },
  { value: 'PRODUCT', label: 'Produit' },
  { value: 'INFRASTRUCTURE', label: 'Infrastructure' },
  { value: 'OTHERS', label: 'Autres' },
];

export default function ProjectsPage() {
  const [status, setStatus] = useState('');
  const [model, setModel] = useState('');
  const [schedulingProject, setSchedulingProject] = useState<Project | null>(null);
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN';

  const { data, isLoading } = useProjects({
    ...(status && { status }),
    ...(model && { model }),
  });

  const projects: import('@ttmflow/shared').Project[] = data?.data || [];

  return (
    <>
      {schedulingProject && (
        <ScheduleSessionModal
          project={schedulingProject}
          onClose={() => setSchedulingProject(null)}
        />
      )}
      <Header
        title="Mes projets"
        subtitle={`${data?.total ?? 0} projet${(data?.total ?? 0) > 1 ? 's' : ''} au total`}
        actions={
          <Link href="/dashboard/projects/new">
            <Button size="sm">
              <Plus size={14} />
              Nouveau TTM
            </Button>
          </Link>
        }
      />

      <div className="flex-1 p-6 space-y-5">
        {/* Filtres */}
        <div className="flex gap-3">
          <Select
            options={STATUS_OPTIONS}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-52"
          />
          <Select
            options={MODEL_OPTIONS}
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="w-44"
          />
        </div>

        {/* Liste */}
        {isLoading ? (
          <LoadingSpinner />
        ) : projects.length === 0 ? (
          <EmptyState
            title="Aucun projet trouvé"
            description="Modifiez vos filtres ou créez un nouveau projet TTM."
            actionLabel="Créer un projet"
            onAction={() => (window.location.href = '/dashboard/projects/new')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onScheduleSession={isAdmin ? setSchedulingProject : undefined}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

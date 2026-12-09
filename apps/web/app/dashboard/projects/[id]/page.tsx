'use client';

import { use, useState } from 'react';
import { ArrowLeft, Send, FileText, AlertTriangle, CalendarDays, Percent } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Header } from '@/components/layout/Header';
import { MilestoneTimeline } from '@/components/projects/MilestoneTimeline';
import { StatusBadge, PriorityBadge } from '@/components/common/StatusBadge';
import { VotePanel } from '@/components/committee/VotePanel';
import { VoteResults } from '@/components/committee/VoteResults';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { useProject, useSubmitProject, useUpdateMilestoneQuorum } from '@/hooks/useProjects';
import { useVoteSummary } from '@/hooks/useVoting';
import { useAuthStore } from '@/stores/authStore';
import { ScheduleSessionModal } from '@/components/sessions/ScheduleSessionModal';
import { formatDate, getInitials, cn } from '@/lib/utils';
import { COMMITTEE_LABELS, MODEL_LABELS, TRACK_LABELS } from '@/lib/constants';
import type { Milestone } from '@ttmflow/shared';

const TABS = [
  { label: 'Vue d\'ensemble', href: (id: string) => `/dashboard/projects/${id}`, exact: true },
  { label: 'Livrables', href: (id: string) => `/dashboard/projects/${id}/deliverables`, icon: FileText },
  { label: 'Risques', href: (id: string) => `/dashboard/projects/${id}/risks`, icon: AlertTriangle },
];

export default function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const pathname = usePathname();
  const { data: project, isLoading } = useProject(id);
  const { user } = useAuthStore();
  const { mutate: submit, isPending: submitting } = useSubmitProject(id);
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  // Quorum — hooks must come before early returns
  const isAdmin = user?.role === 'ADMIN';
  const [editingQuorum, setEditingQuorum] = useState(false);
  const [quorumInput, setQuorumInput] = useState('');

  const activeMilestoneId = project?.milestones?.find(
    (m: Milestone) => m.code === project.currentMilestone,
  )?.id ?? '';

  const { mutate: updateQuorum, isPending: savingQuorum } = useUpdateMilestoneQuorum(
    activeMilestoneId,
    id,
  );
  const { data: voteSummary } = useVoteSummary(activeMilestoneId);

  if (isLoading) return <LoadingSpinner />;
  if (!project) return <div className="p-6 text-slate-500">Projet non trouvé.</div>;

  const isOwner = user?.id === project.ownerId;
  const isCommitteeMember = user?.role === 'COMMITTEE_MEMBER' || user?.role === 'ADMIN';

  // Jalon actif (le courant du projet)
  const activeMilestone: Milestone | undefined = project.milestones?.find(
    (m: Milestone) => m.code === project.currentMilestone,
  );

  const canSubmit = isOwner && ['DRAFT', 'AWAITING_DOCUMENTATION', 'INPUTS_REQUESTED'].includes(project.status);
  const canVote =
    isCommitteeMember &&
    activeMilestone &&
    ['SUBMITTED_TO_COMMITTEE', 'IN_SESSION'].includes(activeMilestone.status);

  // Vote existant de l'utilisateur courant
  const myVote = activeMilestone?.votes?.find((v) => v.userId === user?.id);

  return (
    <>
      {showScheduleModal && (
        <ScheduleSessionModal
          project={project}
          onClose={() => setShowScheduleModal(false)}
        />
      )}
      <Header
        title={project.name}
        subtitle={`${MODEL_LABELS[project.model]} · ${TRACK_LABELS[project.trackOption]}`}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/dashboard/projects">
              <Button variant="outline" size="sm"><ArrowLeft size={14} /> Retour</Button>
            </Link>
            {user?.role === 'ADMIN' && (
              <Button variant="outline" size="sm" onClick={() => setShowScheduleModal(true)}>
                <CalendarDays size={14} /> Fixer une session Live
              </Button>
            )}
            {canSubmit && (
              <Button size="sm" loading={submitting} onClick={() => submit()}>
                <Send size={14} /> Soumettre au comité
              </Button>
            )}
          </div>
        }
      />

      {/* Navigation tabs */}
      <div className="border-b border-slate-200 bg-white px-6">
        <nav className="flex gap-1 -mb-px" aria-label="Onglets projet">
          {TABS.map((tab) => {
            const href = tab.href(id);
            const isActive = tab.exact ? pathname === href : pathname.startsWith(href);
            const Icon = tab.icon;
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium border-b-2 transition-colors',
                  isActive
                    ? 'border-[#2E75B6] text-[#2E75B6]'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300',
                )}
              >
                {Icon && <Icon size={14} />}
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex-1 p-6 space-y-6">
        {/* En-tête du projet */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <StatusBadge status={project.status} />
                  <PriorityBadge priority={project.priority} />
                </div>
                <p className="text-slate-600 text-sm leading-relaxed">{project.description}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-full bg-[#2E75B6]/10 flex items-center justify-center text-[#2E75B6] text-xs font-bold">
                    {getInitials(project.owner.fullName)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-700">{project.owner.fullName}</p>
                    <p className="text-xs text-slate-400">{project.owner.department}</p>
                  </div>
                </div>
                {project.estimatedEndDate && (
                  <p className="text-xs text-slate-400">
                    Fin estimée : {formatDate(project.estimatedEndDate)}
                  </p>
                )}
              </div>
            </div>

            {/* Barre de progression */}
            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Avancement global</span>
                <span className="font-semibold text-slate-700">{project.progress}%</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#2E75B6] to-[#3B82F6] rounded-full transition-all duration-500"
                  style={{ width: `${project.progress}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Timeline des jalons */}
        {project.milestones && project.milestones.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Jalons du projet</CardTitle>
            </CardHeader>
            <CardContent>
              <MilestoneTimeline milestones={project.milestones} />
            </CardContent>
          </Card>
        )}

        {/* Quorum du jalon actif */}
        {activeMilestone && (
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Percent size={14} className="text-[#2E75B6]" />
                  Quorum requis — Jalon {activeMilestone.code.replace('T_MINUS_1', 'T-1')}
                </CardTitle>
                {isAdmin && !editingQuorum && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setQuorumInput(String(activeMilestone.quorumPercent ?? voteSummary?.quorumPercent ?? 60));
                      setEditingQuorum(true);
                    }}
                  >
                    Modifier
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {editingQuorum ? (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={quorumInput}
                      onChange={(e) => setQuorumInput(e.target.value)}
                      className="w-20 border border-slate-200 rounded-lg px-3 py-1.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
                    />
                    <span className="text-sm text-slate-500">% des membres du comité</span>
                  </div>
                  <Button
                    size="sm"
                    loading={savingQuorum}
                    onClick={() => {
                      const v = parseInt(quorumInput, 10);
                      if (v >= 1 && v <= 100) {
                        updateQuorum(v, { onSuccess: () => setEditingQuorum(false) });
                      }
                    }}
                  >
                    Enregistrer
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setEditingQuorum(false)}>
                    Annuler
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-6">
                  <div className="text-center">
                    <p className="text-2xl font-black text-[#2E75B6]">
                      {activeMilestone.quorumPercent ?? voteSummary?.quorumPercent ?? 60}%
                    </p>
                    <p className="text-xs text-slate-400">du comité requis</p>
                  </div>
                  {voteSummary && (
                    <>
                      <div className="text-center">
                        <p className="text-2xl font-black text-slate-700">{voteSummary.quorumNeeded}</p>
                        <p className="text-xs text-slate-400">vote{voteSummary.quorumNeeded > 1 ? 's' : ''} minimum</p>
                      </div>
                      <div className="text-center">
                        <p className={cn('text-2xl font-black', voteSummary.quorumReached ? 'text-green-600' : 'text-orange-500')}>
                          {voteSummary.total}/{voteSummary.quorumNeeded}
                        </p>
                        <p className="text-xs text-slate-400">{voteSummary.quorumReached ? 'Quorum atteint ✓' : 'En attente'}</p>
                      </div>
                      <div className="flex-1">
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={cn('h-full rounded-full transition-all duration-500', voteSummary.quorumReached ? 'bg-green-500' : 'bg-[#2E75B6]')}
                            style={{ width: `${voteSummary.quorumNeeded > 0 ? Math.min((voteSummary.total / voteSummary.quorumNeeded) * 100, 100) : 0}%` }}
                          />
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          {voteSummary.totalMembers} membre{voteSummary.totalMembers > 1 ? 's' : ''} dans le comité ·{' '}
                          <span className="text-green-600 font-medium">{voteSummary.go} GO</span> ·{' '}
                          <span className="text-red-500 font-medium">{voteSummary.nogo} NO GO</span> ·{' '}
                          <span className="text-orange-500 font-medium">{voteSummary.inputs} INPUTS</span>
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Zone de vote / résultats */}
        {activeMilestone && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Vote du membre de comité */}
            {canVote && (
              <Card>
                <CardHeader>
                  <CardTitle>
                    Voter — Jalon {activeMilestone.code.replace('T_MINUS_1', 'T-1')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-slate-500 mb-4">
                    Comité : {COMMITTEE_LABELS[activeMilestone.committeeType]}
                  </p>
                  <VotePanel
                    milestoneId={activeMilestone.id}
                    existingVote={myVote ? { decision: myVote.decision, comment: myVote.comment ?? undefined } : undefined}
                  />
                </CardContent>
              </Card>
            )}

            {/* Résultats des votes */}
            {(['SUBMITTED_TO_COMMITTEE', 'IN_SESSION', 'VALIDATED', 'REJECTED', 'INPUTS_REQUESTED'].includes(
              activeMilestone.status,
            )) && (
              <Card>
                <CardHeader>
                  <CardTitle>Résultats des votes</CardTitle>
                </CardHeader>
                <CardContent>
                  <VoteResults milestoneId={activeMilestone.id} />
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </>
  );
}

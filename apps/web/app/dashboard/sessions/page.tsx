'use client';

import { useState } from 'react';
import { Plus, X, CalendarDays } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { SessionCard, type Session } from '@/components/sessions/SessionCard';
import { useSessions, useCreateSession, useStartSession, useEndSession } from '@/hooks/useSessions';
import { useProjects } from '@/hooks/useProjects';
import { COMMITTEE_LABELS } from '@/lib/constants';
import type { Project } from '@ttmflow/shared';

const MILESTONE_LABELS: Record<string, string> = {
  T_MINUS_1: 'T-1', T0: 'T0', T1: 'T1', T2: 'T2', T3: 'T3', T3C: 'T3C', T4: 'T4',
};

function CreateSessionModal({ onClose }: { onClose: () => void }) {
  const { mutate: create, isPending } = useCreateSession();
  const { data: projectData } = useProjects();
  const projects: Project[] = projectData?.data ?? [];

  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [scheduledAt, setScheduledAt] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(10, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [meetingUrl, setMeetingUrl] = useState('');

  const selectedProject = projects.find((p) => p.id === selectedProjectId);
  const activeMilestone = selectedProject?.milestones?.find(
    (m) => m.code === selectedProject.currentMilestone,
  );
  const committeeLabel = activeMilestone?.committeeType
    ? (COMMITTEE_LABELS as Record<string, string>)[activeMilestone.committeeType] ?? ''
    : '';
  const milestoneLabel = selectedProject
    ? (MILESTONE_LABELS[selectedProject.currentMilestone] ?? selectedProject.currentMilestone)
    : '';
  const autoTitle = selectedProject
    ? `${committeeLabel} — Jalon ${milestoneLabel} — ${selectedProject.name}`
    : '';

  function onSubmit() {
    if (!selectedProjectId || !scheduledAt) return;
    create(
      {
        title: autoTitle,
        scheduledAt,
        durationMinutes: parseInt(durationMinutes, 10),
        projectId: selectedProjectId,
        milestoneId: activeMilestone?.id,
        meetingUrl: meetingUrl || undefined,
      },
      { onSuccess: onClose },
    );
  }

  return (
    <Card className="border-2 border-[#2E75B6]/20 shadow-lg">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <CalendarDays size={16} className="text-[#2E75B6]" />
            Planifier une TTM Live Session
          </CardTitle>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X size={18} />
          </button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Sélection du projet */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Projet *
          </label>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          >
            <option value="">— Sélectionner un projet —</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {MILESTONE_LABELS[p.currentMilestone] ?? p.currentMilestone}
              </option>
            ))}
          </select>
        </div>

        {/* Résumé comité / jalon */}
        {selectedProject && (
          <div className="bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 text-xs text-blue-700">
            <span className="font-semibold">{committeeLabel}</span>
            {committeeLabel && ' — '}
            Jalon {milestoneLabel} · Porteur : {selectedProject.owner.fullName}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            id="scheduledAt"
            label="Date et heure *"
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
          />
          <Input
            id="duration"
            label="Durée (minutes)"
            type="number"
            min={15}
            max={480}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
          />
        </div>

        <Input
          id="meetingUrl"
          label="Lien de réunion (optionnel)"
          type="url"
          placeholder="https://meet.example.com/..."
          value={meetingUrl}
          onChange={(e) => setMeetingUrl(e.target.value)}
        />

        {selectedProject && (
          <p className="text-xs text-slate-400">
            Une notification sera envoyée aux membres du <strong>{committeeLabel}</strong> et au porteur du projet.
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button
            loading={isPending}
            disabled={!selectedProjectId || !scheduledAt}
            onClick={onSubmit}
          >
            Planifier la session
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SessionCardWrapper({ session, onJoin }: { session: Session; onJoin: (s: Session) => void }) {
  const { mutate: start } = useStartSession(session.id);
  const { mutate: end } = useEndSession(session.id);
  return (
    <SessionCard
      session={session}
      onJoin={onJoin}
      onStart={session.status === 'SCHEDULED' ? () => start() : undefined}
      onEnd={session.status === 'IN_PROGRESS' ? () => end() : undefined}
    />
  );
}

export default function SessionsPage() {
  const { data: sessions = [], isLoading } = useSessions();
  const [showCreate, setShowCreate] = useState(false);

  function handleJoin(session: Session) {
    if (session.meetingUrl) {
      window.open(session.meetingUrl, '_blank', 'noopener,noreferrer');
    }
  }

  const upcoming = sessions.filter((s: Session) => s.status === 'SCHEDULED' || s.status === 'IN_PROGRESS');
  const past = sessions.filter((s: Session) => s.status === 'COMPLETED' || s.status === 'CANCELLED');

  if (isLoading) return <LoadingSpinner />;

  return (
    <>
      <Header
        title="Sessions TTM"
        subtitle={`${upcoming.length} session${upcoming.length !== 1 ? 's' : ''} à venir`}
        actions={
          <Button size="sm" onClick={() => setShowCreate(true)}>
            <Plus size={14} />
            Planifier une session
          </Button>
        }
      />

      <div className="flex-1 p-6 space-y-6">
        {showCreate && <CreateSessionModal onClose={() => setShowCreate(false)} />}

        <div>
          <h2 className="text-sm font-semibold text-slate-700 mb-3 uppercase tracking-wide">
            À venir &amp; en cours
          </h2>
          {upcoming.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center bg-slate-50 rounded-lg border border-dashed border-slate-200">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                <CalendarDays size={20} />
              </div>
              <p className="text-sm text-slate-500 mb-3">Aucune session planifiée</p>
              <Button size="sm" onClick={() => setShowCreate(true)}>
                <Plus size={14} /> Planifier une session
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {upcoming.map((s: Session) => (
                <SessionCardWrapper key={s.id} session={s} onJoin={handleJoin} />
              ))}
            </div>
          )}
        </div>

        {past.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-slate-500 mb-3 uppercase tracking-wide">
              Sessions passées
            </h2>
            <div className="space-y-3">
              {past.map((s: Session) => (
                <SessionCardWrapper key={s.id} session={s} onJoin={handleJoin} />
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

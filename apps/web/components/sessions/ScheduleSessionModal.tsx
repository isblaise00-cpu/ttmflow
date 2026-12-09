'use client';

import { useState } from 'react';
import { X, CalendarDays } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useCreateSession } from '@/hooks/useSessions';
import { COMMITTEE_LABELS } from '@/lib/constants';
import type { Project } from '@ttmflow/shared';

const MILESTONE_LABELS: Record<string, string> = {
  T_MINUS_1: 'T-1', T0: 'T0', T1: 'T1', T2: 'T2', T3: 'T3', T3C: 'T3C', T4: 'T4',
};

interface Props {
  project: Project;
  onClose: () => void;
}

export function ScheduleSessionModal({ project, onClose }: Props) {
  const activeMilestone = project.milestones?.find(
    (m) => m.code === project.currentMilestone,
  );

  const committeeLabel = activeMilestone?.committeeType
    ? (COMMITTEE_LABELS as Record<string, string>)[activeMilestone.committeeType] ?? activeMilestone.committeeType
    : '';
  const milestoneLabel = MILESTONE_LABELS[project.currentMilestone] ?? project.currentMilestone;
  const autoTitle = `${committeeLabel} — Jalon ${milestoneLabel} — ${project.name}`;

  // Pré-remplir avec demain à 10h
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);
  const defaultDate = tomorrow.toISOString().slice(0, 16);

  const [scheduledAt, setScheduledAt] = useState(defaultDate);
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [meetingUrl, setMeetingUrl] = useState('');

  const { mutate: create, isPending } = useCreateSession();

  function handleSubmit() {
    create(
      {
        title: autoTitle,
        scheduledAt,
        durationMinutes: parseInt(durationMinutes, 10),
        projectId: project.id,
        milestoneId: activeMilestone?.id,
        meetingUrl: meetingUrl || undefined,
      },
      { onSuccess: onClose },
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <Card className="w-full max-w-md mx-4 shadow-2xl">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays size={16} className="text-[#2E75B6]" />
              Fixer une TTM Live Session
            </CardTitle>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Résumé du projet */}
          <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
            <p className="text-xs text-slate-500 mb-1">Session pour</p>
            <p className="font-semibold text-slate-800 text-sm">{project.name}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {committeeLabel && <span className="font-medium text-[#2E75B6]">{committeeLabel}</span>}
              {committeeLabel && ' · '}
              Jalon {milestoneLabel}
            </p>
          </div>

          {/* Date et heure */}
          <Input
            id="scheduledAt"
            label="Date et heure *"
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
          />

          {/* Durée */}
          <Input
            id="duration"
            label="Durée (minutes)"
            type="number"
            min={15}
            max={480}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
          />

          {/* Lien optionnel */}
          <Input
            id="meetingUrl"
            label="Lien de réunion (optionnel)"
            type="url"
            placeholder="https://meet.example.com/..."
            value={meetingUrl}
            onChange={(e) => setMeetingUrl(e.target.value)}
          />

          {/* Info notifications */}
          <p className="text-xs text-slate-400 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
            Une notification sera envoyée à tous les membres du <strong>{committeeLabel || 'comité'}</strong> et au porteur du projet.
          </p>

          <div className="flex gap-2 justify-end pt-1">
            <Button variant="outline" onClick={onClose}>Annuler</Button>
            <Button loading={isPending} onClick={handleSubmit}>
              <CalendarDays size={14} />
              Fixer la session
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

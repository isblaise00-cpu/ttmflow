'use client';

import { useState } from 'react';
import { Plus, X, CalendarDays } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { SessionCard, type Session } from '@/components/sessions/SessionCard';
import {
  useSessions,
  useCreateSession,
  useStartSession,
  useEndSession,
} from '@/hooks/useSessions';

const sessionSchema = z.object({
  title: z.string().min(3, 'Le titre doit faire au moins 3 caractères'),
  scheduledAt: z.string().min(1, 'La date est requise'),
  durationMinutes: z.coerce.number().min(15).max(480).optional(),
  meetingUrl: z.string().url('URL invalide').optional().or(z.literal('')),
});

type SessionFormValues = z.infer<typeof sessionSchema>;

function CreateSessionModal({ onClose }: { onClose: () => void }) {
  const { mutate: create, isPending } = useCreateSession();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SessionFormValues>({
    resolver: zodResolver(sessionSchema),
    defaultValues: { durationMinutes: 60 },
  });

  function onSubmit(data: SessionFormValues) {
    create(
      {
        ...data,
        meetingUrl: data.meetingUrl || undefined,
      },
      { onSuccess: onClose },
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Planifier une session</CardTitle>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            id="title"
            label="Titre de la session *"
            placeholder="Ex: Comité MTTM — Jalon T-1"
            error={errors.title?.message}
            {...register('title')}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="scheduledAt"
              label="Date et heure *"
              type="datetime-local"
              error={errors.scheduledAt?.message}
              {...register('scheduledAt')}
            />
            <Input
              id="durationMinutes"
              label="Durée (minutes)"
              type="number"
              min={15}
              max={480}
              error={errors.durationMinutes?.message}
              {...register('durationMinutes')}
            />
          </div>
          <Input
            id="meetingUrl"
            label="Lien de réunion"
            type="url"
            placeholder="https://meet.example.com/..."
            error={errors.meetingUrl?.message}
            {...register('meetingUrl')}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" loading={isPending}>
              Planifier
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

// Composant interne pour les boutons Start/End avec hooks individuels
function SessionCardWrapper({
  session,
  onJoin,
}: {
  session: Session;
  onJoin: (s: Session) => void;
}) {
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

  const upcomingSessions = sessions.filter(
    (s: Session) => s.status === 'SCHEDULED' || s.status === 'IN_PROGRESS',
  );
  const pastSessions = sessions.filter(
    (s: Session) => s.status === 'COMPLETED' || s.status === 'CANCELLED',
  );

  if (isLoading) return <LoadingSpinner />;

  return (
    <>
      <Header
        title="Sessions"
        subtitle={`${upcomingSessions.length} session${upcomingSessions.length !== 1 ? 's' : ''} à venir`}
        actions={
          <Button size="sm" onClick={() => setShowCreate(true)}>
            <Plus size={14} />
            Planifier une session
          </Button>
        }
      />

      <div className="flex-1 p-6 space-y-6">
        {/* Formulaire de création */}
        {showCreate && <CreateSessionModal onClose={() => setShowCreate(false)} />}

        {/* Sessions à venir / en cours */}
        <div>
          <h2 className="text-sm font-semibold text-slate-700 mb-3 uppercase tracking-wide">
            À venir &amp; en cours
          </h2>
          {upcomingSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center bg-slate-50 rounded-lg border border-dashed border-slate-200">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                <CalendarDays size={20} />
              </div>
              <p className="text-sm text-slate-500 mb-3">Aucune session planifiée</p>
              <Button size="sm" onClick={() => setShowCreate(true)}>
                <Plus size={14} />
                Planifier une session
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingSessions.map((session: Session) => (
                <SessionCardWrapper
                  key={session.id}
                  session={session}
                  onJoin={handleJoin}
                />
              ))}
            </div>
          )}
        </div>

        {/* Sessions passées */}
        {pastSessions.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-slate-500 mb-3 uppercase tracking-wide">
              Sessions passées
            </h2>
            <div className="space-y-3">
              {pastSessions.map((session: Session) => (
                <SessionCardWrapper
                  key={session.id}
                  session={session}
                  onJoin={handleJoin}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

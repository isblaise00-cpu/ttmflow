'use client';

import { Calendar, Clock, Users, Video, CheckCircle, Circle, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/utils';
import { cn } from '@/lib/utils';

export interface SessionParticipant {
  id: string;
  fullName: string;
}

export interface Session {
  id: string;
  title: string;
  scheduledAt: string;
  durationMinutes?: number;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  projectName?: string;
  milestoneName?: string;
  participants?: SessionParticipant[];
  meetingUrl?: string;
}

interface SessionCardProps {
  session: Session;
  onJoin?: (session: Session) => void;
  onStart?: (session: Session) => void;
  onEnd?: (session: Session) => void;
}

const STATUS_CONFIG: Record<
  Session['status'],
  {
    label: string;
    variant: 'default' | 'info' | 'success' | 'danger' | 'warning';
    icon: React.ReactNode;
  }
> = {
  SCHEDULED: {
    label: 'Planifiée',
    variant: 'info',
    icon: <Circle size={12} />,
  },
  IN_PROGRESS: {
    label: 'En cours',
    variant: 'warning',
    icon: <Loader2 size={12} className="animate-spin" />,
  },
  COMPLETED: {
    label: 'Terminée',
    variant: 'success',
    icon: <CheckCircle size={12} />,
  },
  CANCELLED: {
    label: 'Annulée',
    variant: 'danger',
    icon: <Circle size={12} />,
  },
};

export function SessionCard({ session, onJoin, onStart, onEnd }: SessionCardProps) {
  const statusCfg = STATUS_CONFIG[session.status] ?? STATUS_CONFIG.SCHEDULED;
  const isUpcoming = session.status === 'SCHEDULED';
  const isInProgress = session.status === 'IN_PROGRESS';

  return (
    <Card
      className={cn(
        'hover:shadow-md transition-shadow',
        isInProgress && 'ring-2 ring-[#3B82F6]/40',
      )}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          {/* Main content */}
          <div className="flex-1 min-w-0">
            {/* Title + status */}
            <div className="flex items-start gap-2 flex-wrap mb-2">
              <h3 className="text-sm font-semibold text-slate-800">{session.title}</h3>
              <Badge variant={statusCfg.variant} className="flex items-center gap-1 shrink-0">
                {statusCfg.icon}
                {statusCfg.label}
              </Badge>
            </div>

            {/* Meta */}
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Calendar size={12} />
                <span>{formatDateTime(session.scheduledAt)}</span>
                {session.durationMinutes && (
                  <>
                    <span className="text-slate-300">·</span>
                    <Clock size={12} />
                    <span>{session.durationMinutes} min</span>
                  </>
                )}
              </div>

              {(session.projectName || session.milestoneName) && (
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span className="font-medium text-slate-600">{session.projectName}</span>
                  {session.milestoneName && (
                    <>
                      <span className="text-slate-300">·</span>
                      <span>{session.milestoneName}</span>
                    </>
                  )}
                </div>
              )}

              {session.participants && session.participants.length > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Users size={12} />
                  <span>
                    {session.participants.length} participant
                    {session.participants.length > 1 ? 's' : ''}
                  </span>
                  <span className="text-slate-400">
                    — {session.participants.slice(0, 3).map((p) => p.fullName).join(', ')}
                    {session.participants.length > 3 &&
                      ` +${session.participants.length - 3}`}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-1.5 flex-shrink-0">
            {(isUpcoming || isInProgress) && onJoin && (
              <Button
                size="sm"
                variant={isInProgress ? 'primary' : 'outline'}
                onClick={() => onJoin(session)}
              >
                <Video size={13} />
                Rejoindre
              </Button>
            )}
            {isUpcoming && onStart && (
              <Button size="sm" variant="secondary" onClick={() => onStart(session)}>
                Démarrer
              </Button>
            )}
            {isInProgress && onEnd && (
              <Button size="sm" variant="danger" onClick={() => onEnd(session)}>
                Terminer
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

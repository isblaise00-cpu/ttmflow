'use client';

import { useState } from 'react';
import { Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useActiveSession } from '@/hooks/useSessions';
import { LiveSessionModal } from './LiveSessionModal';

export function LiveSessionButton() {
  const { data: activeSession } = useActiveSession();
  const [open, setOpen] = useState(false);

  const isActive = !!activeSession;
  const isInProgress = activeSession?.status === 'IN_PROGRESS';

  if (!isActive) {
    return (
      <div className="px-3 py-2">
        <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-white/5 text-white/20 cursor-not-allowed select-none">
          <Zap size={14} />
          <span className="text-xs font-bold tracking-wide">TTM LIVE SESSION</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="px-3 py-2">
        <button
          onClick={() => setOpen(true)}
          className={cn(
            'w-full flex items-center gap-2 px-3 py-2.5 rounded-lg font-bold text-xs tracking-wide transition-all duration-300',
            isInProgress
              ? 'bg-green-500 text-white shadow-lg shadow-green-500/30 hover:bg-green-400 animate-pulse'
              : 'bg-green-500/20 text-green-300 border border-green-500/40 hover:bg-green-500/30',
          )}
        >
          <span className={cn(
            'w-2 h-2 rounded-full flex-shrink-0',
            isInProgress ? 'bg-white animate-ping' : 'bg-green-400 animate-pulse',
          )} />
          ENTRER EN TTM LIVE SESSION
        </button>
        {!isInProgress && activeSession?.scheduledAt && (
          <p className="text-[10px] text-white/30 text-center mt-1 px-2">
            {new Date(activeSession.scheduledAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
          </p>
        )}
      </div>

      {open && (
        <LiveSessionModal
          sessionId={activeSession.id}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

'use client';

import { useState } from 'react';
import { ThumbsUp, ThumbsDown, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useCastVote } from '@/hooks/useVoting';
import { cn } from '@/lib/utils';

interface VotePanelProps {
  milestoneId: string;
  existingVote?: { decision: string; comment?: string };
}

const VOTE_OPTIONS = [
  { decision: 'GO',     label: 'GO',     icon: ThumbsUp,    cls: 'border-green-400 bg-green-50 text-green-700 hover:bg-green-100' },
  { decision: 'NOGO',   label: 'NO GO',  icon: ThumbsDown,  cls: 'border-red-400 bg-red-50 text-red-700 hover:bg-red-100' },
  { decision: 'INPUTS', label: 'INPUTS', icon: MessageSquare, cls: 'border-orange-400 bg-orange-50 text-orange-700 hover:bg-orange-100' },
] as const;

export function VotePanel({ milestoneId, existingVote }: VotePanelProps) {
  const [selected, setSelected] = useState<string>(existingVote?.decision || '');
  const [comment, setComment] = useState(existingVote?.comment || '');
  const { mutate: castVote, isPending } = useCastVote(milestoneId);

  const handleSubmit = () => {
    if (!selected) return;
    castVote({ decision: selected, comment: comment || undefined });
  };

  return (
    <div className="space-y-4">
      <p className="text-sm font-medium text-slate-700">Votre décision :</p>

      {/* Boutons de vote */}
      <div className="flex gap-3">
        {VOTE_OPTIONS.map(({ decision, label, icon: Icon, cls }) => (
          <button
            key={decision}
            onClick={() => setSelected(decision)}
            className={cn(
              'flex-1 flex flex-col items-center gap-2 py-4 rounded-lg border-2 font-semibold text-sm transition-all',
              cls,
              selected === decision ? 'ring-2 ring-offset-2 ring-current scale-105' : 'opacity-70 hover:opacity-100',
            )}
          >
            <Icon size={20} />
            {label}
          </button>
        ))}
      </div>

      {/* Commentaire */}
      <Textarea
        label="Commentaire (optionnel)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Justifiez votre décision…"
        rows={3}
      />

      <Button
        onClick={handleSubmit}
        disabled={!selected}
        loading={isPending}
        className="w-full"
      >
        {existingVote ? 'Modifier mon vote' : 'Enregistrer mon vote'}
      </Button>
    </div>
  );
}

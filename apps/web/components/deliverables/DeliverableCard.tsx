'use client';

import { FileText, Send, Edit, Clock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/utils';

export interface Deliverable {
  id: string;
  title: string;
  version: number;
  status: 'DRAFT' | 'SUBMITTED' | 'VALIDATED' | 'REJECTED';
  contentHtml?: string;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
}

interface DeliverableCardProps {
  deliverable: Deliverable;
  onEdit?: (deliverable: Deliverable) => void;
  onSubmit?: (deliverable: Deliverable) => void;
  submitting?: boolean;
}

const STATUS_CONFIG: Record<
  Deliverable['status'],
  { label: string; variant: 'default' | 'success' | 'danger' | 'warning' | 'info' }
> = {
  DRAFT: { label: 'Brouillon', variant: 'default' },
  SUBMITTED: { label: 'Soumis', variant: 'info' },
  VALIDATED: { label: 'Validé', variant: 'success' },
  REJECTED: { label: 'Rejeté', variant: 'danger' },
};

export function DeliverableCard({
  deliverable,
  onEdit,
  onSubmit,
  submitting = false,
}: DeliverableCardProps) {
  const statusCfg = STATUS_CONFIG[deliverable.status] ?? STATUS_CONFIG.DRAFT;
  const isDraft = deliverable.status === 'DRAFT';

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          {/* Icon + info */}
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-[#2E75B6]/10 flex items-center justify-center text-[#2E75B6]">
              <FileText size={16} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-semibold text-slate-800 truncate">
                  {deliverable.title}
                </h3>
                <Badge variant="info" className="shrink-0">
                  v{deliverable.version}
                </Badge>
                <Badge variant={statusCfg.variant} className="shrink-0">
                  {statusCfg.label}
                </Badge>
              </div>

              <div className="flex items-center gap-1 mt-1 text-xs text-slate-400">
                <Clock size={11} />
                <span>
                  {deliverable.submittedAt
                    ? `Soumis le ${formatDate(deliverable.submittedAt)}`
                    : `Modifié le ${formatDate(deliverable.updatedAt)}`}
                </span>
              </div>

              {deliverable.contentHtml && (
                <div
                  className="mt-2 text-xs text-slate-500 line-clamp-2 prose prose-xs max-w-none"
                  /* eslint-disable-next-line react/no-danger */
                  dangerouslySetInnerHTML={{ __html: deliverable.contentHtml }}
                />
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {onEdit && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit(deliverable)}
                title="Éditer"
              >
                <Edit size={14} />
                <span className="hidden sm:inline">Éditer</span>
              </Button>
            )}
            {onSubmit && isDraft && (
              <Button
                size="sm"
                onClick={() => onSubmit(deliverable)}
                loading={submitting}
                title="Soumettre"
              >
                <Send size={14} />
                <span className="hidden sm:inline">Soumettre</span>
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

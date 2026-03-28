'use client';

import { use, useState } from 'react';
import { Plus, X, Shield, AlertTriangle } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { RiskMatrix, type Risk } from '@/components/risks/RiskMatrix';
import { RiskForm } from '@/components/risks/RiskForm';
import { useRisks, useCreateRisk, useUpdateRisk, useDeleteRisk } from '@/hooks/useRisks';
import { cn } from '@/lib/utils';

const LEVEL_LABELS: Record<string, string> = {
  LOW: 'Faible',
  MEDIUM: 'Moyen',
  HIGH: 'Élevé',
  CRITICAL: 'Critique',
};

const STATUS_LABELS: Record<string, string> = {
  OPEN: 'Ouvert',
  MITIGATED: 'Mitigé',
  CLOSED: 'Clôturé',
  ACCEPTED: 'Accepté',
};

function getCriticityBadge(prob: string, impact: string) {
  const levelOrder = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
  const p = levelOrder.indexOf(prob) + 1;
  const i = levelOrder.indexOf(impact) + 1;
  const score = p * i;
  if (score <= 2) return { label: 'Faible', className: 'bg-green-100 text-green-700' };
  if (score <= 6) return { label: 'Modéré', className: 'bg-yellow-100 text-yellow-700' };
  if (score <= 9) return { label: 'Élevé', className: 'bg-orange-100 text-orange-700' };
  return { label: 'Critique', className: 'bg-red-100 text-red-700' };
}

type ModalState =
  | { mode: 'create' }
  | { mode: 'edit'; risk: Risk }
  | null;

export default function RisksPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: projectId } = use(params);
  const { data: risks = [], isLoading } = useRisks(projectId);
  const { mutate: createRisk, isPending: creating } = useCreateRisk(projectId);
  const { mutate: deleteRisk } = useDeleteRisk(projectId);

  const [modal, setModal] = useState<ModalState>(null);
  const [selectedRisk, setSelectedRisk] = useState<Risk | null>(null);

  const editingRiskId = modal?.mode === 'edit' ? modal.risk.id : '';
  const { mutate: updateRisk, isPending: updating } = useUpdateRisk(editingRiskId, projectId);

  function handleFormSubmit(data: Record<string, unknown>) {
    if (modal?.mode === 'create') {
      createRisk(data, { onSuccess: () => setModal(null) });
    } else if (modal?.mode === 'edit') {
      updateRisk(data, { onSuccess: () => setModal(null) });
    }
  }

  function handleMatrixClick(risk: Risk) {
    setSelectedRisk(risk);
  }

  if (isLoading) return <LoadingSpinner />;

  return (
    <>
      <Header
        title="Risques"
        subtitle={`${risks.length} risque${risks.length !== 1 ? 's' : ''} identifié${risks.length !== 1 ? 's' : ''}`}
        actions={
          <Button size="sm" onClick={() => setModal({ mode: 'create' })}>
            <Plus size={14} />
            Ajouter un risque
          </Button>
        }
      />

      <div className="flex-1 p-6 space-y-6">
        {/* Matrice des risques */}
        {risks.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Matrice des risques</CardTitle>
            </CardHeader>
            <CardContent>
              <RiskMatrix risks={risks} onRiskClick={handleMatrixClick} />
            </CardContent>
          </Card>
        )}

        {/* Détail risque sélectionné depuis la matrice */}
        {selectedRisk && (
          <Card className="border-[#2E75B6]/30 bg-blue-50/30">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-800 mb-1">
                    {selectedRisk.description}
                  </p>
                  <p className="text-xs text-slate-500">
                    Probabilité : {LEVEL_LABELS[selectedRisk.probability]} · Impact :{' '}
                    {LEVEL_LABELS[selectedRisk.impact]}
                  </p>
                  {selectedRisk.mitigation && (
                    <p className="text-xs text-slate-500 mt-1">
                      Mitigation : {selectedRisk.mitigation}
                    </p>
                  )}
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setModal({ mode: 'edit', risk: selectedRisk })}
                  >
                    Modifier
                  </Button>
                  <button
                    type="button"
                    onClick={() => setSelectedRisk(null)}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Modal ajout/édition */}
        {modal && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>
                  {modal.mode === 'create' ? 'Ajouter un risque' : 'Modifier le risque'}
                </CardTitle>
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            </CardHeader>
            <CardContent>
              <RiskForm
                defaultValues={modal.mode === 'edit' ? modal.risk : undefined}
                onSubmit={handleFormSubmit}
                onCancel={() => setModal(null)}
                isSubmitting={creating || updating}
              />
            </CardContent>
          </Card>
        )}

        {/* Tableau des risques */}
        {risks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-4">
              <Shield size={24} />
            </div>
            <h3 className="text-base font-medium text-slate-700 mb-1">Aucun risque identifié</h3>
            <p className="text-sm text-slate-400 mb-4">
              Commencez par documenter les risques de ce projet.
            </p>
            <Button onClick={() => setModal({ mode: 'create' })}>
              <Plus size={14} />
              Ajouter un risque
            </Button>
          </div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Liste des risques</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        Description
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">
                        Probabilité
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        Impact
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        Criticité
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        Statut
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {risks.map((risk: Risk, idx: number) => {
                      const criticity = getCriticityBadge(risk.probability, risk.impact);
                      return (
                        <tr
                          key={risk.id}
                          className={cn(
                            'border-b border-slate-50 hover:bg-slate-50/60 transition-colors',
                            idx % 2 === 0 ? '' : 'bg-slate-50/30',
                          )}
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-start gap-2">
                              <AlertTriangle
                                size={14}
                                className={cn(
                                  'mt-0.5 flex-shrink-0',
                                  criticity.label === 'Critique'
                                    ? 'text-red-500'
                                    : criticity.label === 'Élevé'
                                      ? 'text-orange-500'
                                      : 'text-slate-400',
                                )}
                              />
                              <div>
                                <p className="text-slate-800 font-medium line-clamp-2">
                                  {risk.description}
                                </p>
                                {risk.mitigation && (
                                  <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                                    {risk.mitigation}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                            {LEVEL_LABELS[risk.probability]}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                            {LEVEL_LABELS[risk.impact]}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={cn(
                                'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
                                criticity.className,
                              )}
                            >
                              {criticity.label}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-slate-100 text-slate-600">
                              {STATUS_LABELS[risk.status] ?? risk.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setModal({ mode: 'edit', risk })}
                              >
                                Modifier
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                onClick={() => deleteRisk(risk.id)}
                              >
                                Supprimer
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}

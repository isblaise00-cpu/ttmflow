'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

export interface Risk {
  id: string;
  description: string;
  probability: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  impact: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: string;
  mitigation?: string;
}

interface RiskMatrixProps {
  risks: Risk[];
  onRiskClick?: (risk: Risk) => void;
}

const LEVEL_ORDER: Risk['probability'][] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const LEVEL_LABELS: Record<string, string> = {
  LOW: 'Faible',
  MEDIUM: 'Moyen',
  HIGH: 'Élevé',
  CRITICAL: 'Critique',
};

/** Criticité = (index probabilité + 1) * (index impact + 1), max = 16 */
function getCriticityColor(prob: string, impact: string): string {
  const p = LEVEL_ORDER.indexOf(prob as Risk['probability']) + 1;
  const i = LEVEL_ORDER.indexOf(impact as Risk['impact']) + 1;
  const score = p * i;
  if (score <= 2) return 'bg-green-50 border-green-200';
  if (score <= 6) return 'bg-yellow-50 border-yellow-200';
  if (score <= 9) return 'bg-orange-50 border-orange-200';
  return 'bg-red-50 border-red-200';
}

function getRiskDotColor(prob: string, impact: string): string {
  const p = LEVEL_ORDER.indexOf(prob as Risk['probability']) + 1;
  const i = LEVEL_ORDER.indexOf(impact as Risk['impact']) + 1;
  const score = p * i;
  if (score <= 2) return 'bg-green-500';
  if (score <= 6) return 'bg-yellow-500';
  if (score <= 9) return 'bg-orange-500';
  return 'bg-red-500';
}

interface TooltipState {
  risk: Risk;
  x: number;
  y: number;
}

export function RiskMatrix({ risks, onRiskClick }: RiskMatrixProps) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  // Probabilités en ordonnée (CRITICAL en haut → LOW en bas)
  const probRows = [...LEVEL_ORDER].reverse();
  // Impact en abscisse (LOW à gauche → CRITICAL à droite)
  const impactCols = LEVEL_ORDER;

  return (
    <div className="relative">
      <div className="overflow-x-auto">
        {/* Layout : label axe Y à gauche + grille */}
        <div className="flex items-center gap-2">
          {/* Axe Probabilité (vertical) */}
          <div className="flex flex-col items-center justify-center self-stretch">
            <span
              className="text-xs font-medium text-slate-500 whitespace-nowrap"
              style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
            >
              Probabilité →
            </span>
          </div>

          {/* Grille + labels axe X */}
          <div className="flex-1">
            <div
              className="grid"
              style={{
                gridTemplateColumns: `80px repeat(${impactCols.length}, minmax(72px, 1fr))`,
              }}
            >
              {/* Ligne d'en-tête : cellule vide + labels impact */}
              <div />
              {impactCols.map((impact) => (
                <div
                  key={impact}
                  className="text-center text-xs font-medium text-slate-500 pb-1"
                >
                  {LEVEL_LABELS[impact]}
                </div>
              ))}

              {/* Lignes de données */}
              {probRows.map((prob) => (
                <>
                  {/* Label probabilité */}
                  <div
                    key={`label-${prob}`}
                    className="flex items-center justify-end pr-2 text-xs font-medium text-slate-500 h-16"
                  >
                    {LEVEL_LABELS[prob]}
                  </div>

                  {/* Cellules impact */}
                  {impactCols.map((impact) => {
                    const cellRisks = risks.filter(
                      (r) => r.probability === prob && r.impact === impact,
                    );
                    return (
                      <div
                        key={`${prob}-${impact}`}
                        className={cn(
                          'h-16 border rounded-sm flex flex-wrap items-center justify-center gap-1 p-1',
                          getCriticityColor(prob, impact),
                        )}
                      >
                        {cellRisks.map((risk) => (
                          <button
                            key={risk.id}
                            type="button"
                            className={cn(
                              'w-5 h-5 rounded-full flex-shrink-0 cursor-pointer',
                              'hover:scale-125 transition-transform ring-2 ring-white shadow-sm',
                              getRiskDotColor(risk.probability, risk.impact),
                            )}
                            onMouseEnter={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              setTooltip({ risk, x: rect.left, y: rect.top });
                            }}
                            onMouseLeave={() => setTooltip(null)}
                            onClick={() => onRiskClick?.(risk)}
                            title={risk.description}
                            aria-label={`Risque : ${risk.description}`}
                          />
                        ))}
                      </div>
                    );
                  })}
                </>
              ))}
            </div>

            {/* Axe Impact (horizontal) */}
            <p className="text-center text-xs font-medium text-slate-500 mt-1">Impact →</p>
          </div>
        </div>
      </div>

      {/* Légende */}
      <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-slate-500">
        {[
          { color: 'bg-green-500', label: 'Faible' },
          { color: 'bg-yellow-500', label: 'Modéré' },
          { color: 'bg-orange-500', label: 'Élevé' },
          { color: 'bg-red-500', label: 'Critique' },
        ].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-1">
            <span className={cn('w-3 h-3 rounded-full', color)} />
            <span>{label}</span>
          </div>
        ))}
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="fixed z-50 bg-[#1B3A5C] text-white text-xs rounded-lg px-3 py-2 max-w-xs shadow-lg pointer-events-none"
          style={{ left: tooltip.x + 12, top: tooltip.y - 40 }}
        >
          <p className="font-semibold mb-0.5">{tooltip.risk.description}</p>
          <p className="text-slate-300">
            Prob: {LEVEL_LABELS[tooltip.risk.probability]} · Impact:{' '}
            {LEVEL_LABELS[tooltip.risk.impact]}
          </p>
          {tooltip.risk.mitigation && (
            <p className="text-slate-300 mt-1 line-clamp-2">{tooltip.risk.mitigation}</p>
          )}
        </div>
      )}
    </div>
  );
}

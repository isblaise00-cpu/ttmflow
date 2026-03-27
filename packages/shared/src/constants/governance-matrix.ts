// packages/shared/constants/governance-matrix.ts
// ⭐ SOURCE DE VÉRITÉ UNIQUE — Ne jamais dupliquer cette logique

export type ModelType = 'PRODUCT' | 'INFRASTRUCTURE' | 'OTHERS';
export type TrackType = 'FULL_TRACK' | 'FAST_TRACK' | 'SUPER_FAST_TRACK';
export type MilestoneType = 'T_MINUS_1' | 'T0' | 'T1' | 'T2' | 'T3' | 'T3C' | 'T4';
export type CommitteeTypeCode = 'MTTM' | 'COMMERCIAL' | 'TECHNIQUE' | 'PROJET_CAB' | 'OTTM';

// Ordre séquentiel complet des jalons
export const MILESTONE_ORDER: MilestoneType[] = [
  'T_MINUS_1', 'T0', 'T1', 'T2', 'T3', 'T3C', 'T4',
];

// Labels d'affichage
export const MILESTONE_LABELS: Record<MilestoneType, string> = {
  T_MINUS_1: 'T-1',
  T0: 'T0',
  T1: 'T1',
  T2: 'T2',
  T3: 'T3',
  T3C: 'T3C',
  T4: 'T4',
};

// Description des jalons
export const MILESTONE_DESCRIPTIONS: Record<MilestoneType, string> = {
  T_MINUS_1: 'Pré-cadrage — Validation de l\'opportunité et de la faisabilité',
  T0: 'Lancement officiel — Validation du projet et de son périmètre',
  T1: 'Conception — Validation du design et des spécifications',
  T2: 'Développement — Validation de l\'avancement et des livrables',
  T3: 'Recette — Validation de la qualité et de la conformité',
  T3C: 'Certification — Validation technique spécifique',
  T4: 'Go-To-Market — Lancement officiel sur le marché',
};

// Jalons requis par option de track
export const TRACK_MILESTONES: Record<TrackType, MilestoneType[]> = {
  FULL_TRACK:       ['T_MINUS_1', 'T0', 'T1', 'T2', 'T3', 'T4'],
  FAST_TRACK:       ['T_MINUS_1', 'T0', 'T3', 'T4'],
  SUPER_FAST_TRACK: ['T0', 'T3', 'T4'],
};

// Jalon de départ par track
export const TRACK_START_MILESTONE: Record<TrackType, MilestoneType> = {
  FULL_TRACK:       'T_MINUS_1',
  FAST_TRACK:       'T_MINUS_1',
  SUPER_FAST_TRACK: 'T0',
};

// Labels des tracks
export const TRACK_LABELS: Record<TrackType, string> = {
  FULL_TRACK:       'Full Track',
  FAST_TRACK:       'Fast Track',
  SUPER_FAST_TRACK: 'Super Fast Track',
};

// Labels des modèles
export const MODEL_LABELS: Record<ModelType, string> = {
  PRODUCT:        'Produit',
  INFRASTRUCTURE: 'Infrastructure',
  OTHERS:         'Autres',
};

// Labels des comités
export const COMMITTEE_LABELS: Record<CommitteeTypeCode, string> = {
  MTTM:       'Comité MTTM',
  COMMERCIAL: 'Comité Commercial',
  TECHNIQUE:  'Comité Technique',
  PROJET_CAB: 'Comité Projet / CAB',
  OTTM:       'Comité OTTM',
};

// ⭐ MATRICE DE GOUVERNANCE — Quel comité valide quel jalon
// Structure: GOVERNANCE_MATRIX[modèle][jalon] = comité responsable
export const GOVERNANCE_MATRIX: Record<ModelType, Partial<Record<MilestoneType, CommitteeTypeCode>>> = {
  PRODUCT: {
    T_MINUS_1: 'COMMERCIAL',
    T0: 'MTTM',
    T1: 'PROJET_CAB',
    T2: 'PROJET_CAB',
    T3: 'COMMERCIAL',
    T4: 'MTTM',
  },
  INFRASTRUCTURE: {
    T_MINUS_1: 'TECHNIQUE',
    T0: 'MTTM',
    T1: 'PROJET_CAB',
    T2: 'PROJET_CAB',
    T3: 'TECHNIQUE',
    T4: 'MTTM',
  },
  OTHERS: {
    T_MINUS_1: 'OTTM',
    T0: 'MTTM',
    T1: 'PROJET_CAB',
    T2: 'PROJET_CAB',
    T3: 'OTTM',
    T4: 'MTTM',
  },
};

/**
 * Retourne le comité responsable d'un jalon pour un modèle donné
 */
export function getResponsibleCommittee(
  model: ModelType,
  milestone: MilestoneType,
): CommitteeTypeCode | null {
  return GOVERNANCE_MATRIX[model]?.[milestone] ?? null;
}

/**
 * Retourne les jalons requis pour une combinaison modèle/track
 * avec le comité responsable de chacun
 */
export function getProjectMilestones(
  model: ModelType,
  track: TrackType,
): Array<{ code: MilestoneType; committee: CommitteeTypeCode; order: number; label: string }> {
  const requiredMilestones = TRACK_MILESTONES[track];
  return requiredMilestones.map((code, index) => ({
    code,
    committee: GOVERNANCE_MATRIX[model][code]!,
    order: index + 1,
    label: MILESTONE_LABELS[code],
  }));
}

/**
 * Retourne le prochain jalon après un GO
 * Retourne null si le projet est terminé (T4 validé)
 */
export function getNextMilestone(
  track: TrackType,
  currentMilestone: MilestoneType,
): MilestoneType | null {
  const milestones = TRACK_MILESTONES[track];
  const currentIndex = milestones.indexOf(currentMilestone);
  if (currentIndex === -1 || currentIndex >= milestones.length - 1) return null;
  return milestones[currentIndex + 1];
}

/**
 * Calcule le pourcentage d'avancement
 */
export function calculateProgress(
  track: TrackType,
  currentMilestone: MilestoneType,
  isValidated: boolean,
): number {
  const milestones = TRACK_MILESTONES[track];
  const currentIndex = milestones.indexOf(currentMilestone);
  if (currentIndex === -1) return 0;
  const validatedCount = isValidated ? currentIndex + 1 : currentIndex;
  return Math.round((validatedCount / milestones.length) * 100);
}

/**
 * Vérifie si un jalon est requis pour un track donné
 */
export function isMilestoneRequired(track: TrackType, milestone: MilestoneType): boolean {
  return TRACK_MILESTONES[track].includes(milestone);
}

/**
 * Retourne le jalon précédent dans la séquence du track
 */
export function getPreviousMilestone(
  track: TrackType,
  currentMilestone: MilestoneType,
): MilestoneType | null {
  const milestones = TRACK_MILESTONES[track];
  const currentIndex = milestones.indexOf(currentMilestone);
  if (currentIndex <= 0) return null;
  return milestones[currentIndex - 1];
}

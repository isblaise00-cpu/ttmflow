// Utilitaires pour la gestion des jalons

import {
  MILESTONE_ORDER,
  MILESTONE_LABELS,
  TRACK_MILESTONES,
  type MilestoneType,
  type TrackType,
} from '../constants/governance-matrix';

/**
 * Retourne l'index global d'un jalon dans MILESTONE_ORDER
 */
export function getMilestoneGlobalIndex(milestone: MilestoneType): number {
  return MILESTONE_ORDER.indexOf(milestone);
}

/**
 * Compare deux jalons dans la séquence d'un track
 * Retourne -1, 0, ou 1 (comme un comparateur de tri)
 */
export function compareMilestones(
  track: TrackType,
  a: MilestoneType,
  b: MilestoneType,
): number {
  const milestones = TRACK_MILESTONES[track];
  return milestones.indexOf(a) - milestones.indexOf(b);
}

/**
 * Retourne le label d'affichage d'un jalon
 */
export function getMilestoneLabel(milestone: MilestoneType): string {
  return MILESTONE_LABELS[milestone];
}

/**
 * Formate une durée en jours ouvrés en texte lisible
 */
export function formatDurationDays(days: number): string {
  if (days === 0) return 'Aujourd\'hui';
  if (days === 1) return '1 jour';
  if (days < 7) return `${days} jours`;
  const weeks = Math.floor(days / 7);
  const remaining = days % 7;
  if (weeks === 1 && remaining === 0) return '1 semaine';
  if (remaining === 0) return `${weeks} semaines`;
  return `${weeks}sem ${remaining}j`;
}

/**
 * Calcule le nombre de jours entre deux dates
 */
export function daysBetween(dateA: Date, dateB: Date): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round(Math.abs(dateB.getTime() - dateA.getTime()) / msPerDay);
}

/**
 * Vérifie si un jalon est en retard
 */
export function isMilestoneOverdue(dueDate: Date, completedAt?: Date): boolean {
  const compareDate = completedAt ?? new Date();
  return compareDate > dueDate;
}

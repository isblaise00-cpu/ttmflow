// Statuts des projets et jalons

export const PROJECT_STATUS_LABELS: Record<string, string> = {
  DRAFT:                  'Brouillon',
  AWAITING_DOCUMENTATION: 'En attente de documentation',
  SUBMITTED_TO_COMMITTEE: 'Soumis au comité',
  IN_SESSION:             'En session',
  VALIDATED:              'Validé',
  REJECTED:               'Rejeté',
  INPUTS_REQUESTED:       'Inputs demandés',
  CLOSED:                 'Clôturé',
  ARCHIVED:               'Archivé',
};

export const VOTE_DECISION_LABELS: Record<string, string> = {
  GO:     'GO',
  NOGO:   'NO GO',
  INPUTS: 'INPUTS',
};

export const PRIORITY_LABELS: Record<string, string> = {
  LOW:      'Faible',
  MEDIUM:   'Moyen',
  HIGH:     'Élevé',
  CRITICAL: 'Critique',
};

export const RISK_LEVEL_LABELS: Record<string, string> = {
  LOW:      'Faible',
  MEDIUM:   'Moyen',
  HIGH:     'Élevé',
  CRITICAL: 'Critique',
};

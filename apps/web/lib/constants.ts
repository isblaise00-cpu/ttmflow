export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
export const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001';

export const STATUS_COLORS: Record<string, string> = {
  DRAFT:                  'bg-slate-100 text-slate-600',
  AWAITING_DOCUMENTATION: 'bg-yellow-100 text-yellow-700',
  SUBMITTED_TO_COMMITTEE: 'bg-blue-100 text-blue-700',
  IN_SESSION:             'bg-purple-100 text-purple-700',
  VALIDATED:              'bg-green-100 text-green-700',
  REJECTED:               'bg-red-100 text-red-700',
  INPUTS_REQUESTED:       'bg-orange-100 text-orange-700',
  CLOSED:                 'bg-slate-100 text-slate-500',
  ARCHIVED:               'bg-slate-100 text-slate-400',
};

export const STATUS_LABELS: Record<string, string> = {
  DRAFT:                  'Brouillon',
  AWAITING_DOCUMENTATION: 'En attente de docs',
  SUBMITTED_TO_COMMITTEE: 'Soumis au comité',
  IN_SESSION:             'En session',
  VALIDATED:              'Validé',
  REJECTED:               'Rejeté',
  INPUTS_REQUESTED:       'Inputs demandés',
  CLOSED:                 'Clôturé',
  ARCHIVED:               'Archivé',
};

export const PRIORITY_COLORS: Record<string, string> = {
  LOW:      'bg-slate-100 text-slate-600',
  MEDIUM:   'bg-blue-100 text-blue-700',
  HIGH:     'bg-orange-100 text-orange-700',
  CRITICAL: 'bg-red-100 text-red-700',
};

export const PRIORITY_LABELS: Record<string, string> = {
  LOW:      'Faible',
  MEDIUM:   'Moyen',
  HIGH:     'Élevé',
  CRITICAL: 'Critique',
};

export const MODEL_LABELS: Record<string, string> = {
  PRODUCT:        'Produit',
  INFRASTRUCTURE: 'Infrastructure',
  OTHERS:         'Autres',
};

export const TRACK_LABELS: Record<string, string> = {
  FULL_TRACK:       'Full Track',
  FAST_TRACK:       'Fast Track',
  SUPER_FAST_TRACK: 'Super Fast Track',
};

export const COMMITTEE_LABELS: Record<string, string> = {
  MTTM:       'Comité MTTM',
  COMMERCIAL: 'Comité Commercial',
  TECHNIQUE:  'Comité Technique',
  PROJET_CAB: 'Comité Projet / CAB',
  OTTM:       'Comité OTTM',
};

export const VOTE_COLORS = {
  GO:     { bg: 'bg-green-50', border: 'border-green-500', text: 'text-green-700', btn: 'bg-green-600 hover:bg-green-700' },
  NOGO:   { bg: 'bg-red-50',   border: 'border-red-500',   text: 'text-red-700',   btn: 'bg-red-600 hover:bg-red-700' },
  INPUTS: { bg: 'bg-orange-50', border: 'border-orange-500', text: 'text-orange-700', btn: 'bg-orange-500 hover:bg-orange-600' },
};

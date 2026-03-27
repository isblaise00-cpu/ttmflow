// Rôles utilisateur et leurs permissions

export const USER_ROLES = {
  OWNER:            'OWNER',
  COMMITTEE_MEMBER: 'COMMITTEE_MEMBER',
  ADMIN:            'ADMIN',
  OBSERVER:         'OBSERVER',
} as const;

export type UserRole = typeof USER_ROLES[keyof typeof USER_ROLES];

export const ROLE_LABELS: Record<UserRole, string> = {
  OWNER:            'Porteur de projet',
  COMMITTEE_MEMBER: 'Membre de comité',
  ADMIN:            'Administrateur',
  OBSERVER:         'Observateur',
};

// Permissions par rôle
export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  OWNER: [
    'project:create',
    'project:read:own',
    'project:update:own',
    'project:submit',
    'deliverable:create',
    'deliverable:update:own',
    'risk:create',
    'risk:update:own',
  ],
  COMMITTEE_MEMBER: [
    'project:read:assigned',
    'vote:cast',
    'session:join',
    'deliverable:read',
    'deliverable:comment',
  ],
  ADMIN: ['*'], // Toutes les permissions
  OBSERVER: [
    'project:read:all',
    'session:watch',
    'analytics:read',
  ],
};

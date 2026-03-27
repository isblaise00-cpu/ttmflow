// Point d'entrée du package shared — exporte tout
export * from './types/index';
export * from './constants/governance-matrix';
export * from './constants/statuses';
// roles.ts exporte UserRole déjà défini dans types/index — on exporte uniquement les constantes
export { ROLE_LABELS, ROLE_PERMISSIONS, USER_ROLES } from './constants/roles';
export * from './utils/milestone-helpers';

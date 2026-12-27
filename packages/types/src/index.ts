/**
 * Approved application roles for Role-Based Access Control (RBAC).
 * Identity and passwords are managed by Keycloak.
 */
export const USER_ROLES = ['ADMIN', 'TEACHER', 'STUDENT'] as const;

export type UserRole = (typeof USER_ROLES)[number];

export * from './evaluation.js';

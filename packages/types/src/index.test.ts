import { describe, expect, it } from 'vitest';
import { USER_ROLES } from './index';

describe('USER_ROLES', () => {
  it('defines exactly the approved RBAC roles', () => {
    expect(USER_ROLES).toEqual(['ADMIN', 'TEACHER', 'STUDENT']);
  });
});

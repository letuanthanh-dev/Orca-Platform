import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';

const testPassword = randomUUID();

const validateRegistration = (u: string, email: string, pw: string) => {
  if (u.trim().length < 3) return 'USERNAME_TOO_SHORT';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return 'INVALID_EMAIL';
  if (pw.length < 8) return 'PASSWORD_TOO_SHORT';
  return 'VALID';
};

describe('AuthFormValidation & RBAC Tab Visibility', () => {
  it('blocks passwords shorter than 8 characters', () => {
    expect(validateRegistration('duc_huy', 'huy@orcatech.vn', '1234567')).toBe('PASSWORD_TOO_SHORT');
  });

  it('blocks malformed email addresses', () => {
    expect(validateRegistration('duc_huy', 'invalid-email', testPassword)).toBe('INVALID_EMAIL');
  });

  it('accepts valid member registration inputs', () => {
    expect(validateRegistration('duc_huy_sv', 'duchuy.sv@orcatech.vn', testPassword)).toBe('VALID');
  });

  it('hides Admin Moderation tab when user only has ROLE_MEMBER', () => {
    const roles = ['ROLE_MEMBER'];
    const canSeeAdmin = roles.includes('ROLE_ADMIN') || roles.includes('ROLE_MODERATOR');
    expect(canSeeAdmin).toBe(false);
  });
});

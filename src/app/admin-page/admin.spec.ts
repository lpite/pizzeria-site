import { isAdminEmail } from '../../../lib/admin';

describe('isAdminEmail (ADMIN_EMAILS allowlist)', () => {
  function setAdminEmails(value: string): void {
    (globalThis as Record<string, unknown>)['process'] = {
      env: { ADMIN_EMAILS: value },
    };
  }

  afterEach(() => {
    delete (globalThis as Record<string, unknown>)['process'];
  });

  it('accepts a single listed email', () => {
    setAdminEmails('boss@example.com');

    expect(isAdminEmail('boss@example.com')).toBe(true);
  });

  it('accepts any of multiple comma-separated emails', () => {
    setAdminEmails(
      'boss@example.com, manager@example.com,manager2@example.com'
    );

    expect(isAdminEmail('boss@example.com')).toBe(true);
    expect(isAdminEmail('manager@example.com')).toBe(true);
    expect(isAdminEmail('manager2@example.com')).toBe(true);
    expect(isAdminEmail('stranger@example.com')).toBe(false);
  });

  it('ignores surrounding whitespace and case', () => {
    setAdminEmails('  Boss@Example.com ,MANAGER@example.com  ');

    expect(isAdminEmail('boss@example.com')).toBe(true);
    expect(isAdminEmail('manager@EXAMPLE.com')).toBe(true);
  });

  it('rejects everyone when the allowlist is empty or missing', () => {
    setAdminEmails('');
    expect(isAdminEmail('boss@example.com')).toBe(false);

    setAdminEmails(' , ,');
    expect(isAdminEmail('boss@example.com')).toBe(false);

    delete (globalThis as Record<string, unknown>)['process'];
    expect(isAdminEmail('boss@example.com')).toBe(false);
  });

  it('rejects empty emails', () => {
    setAdminEmails('boss@example.com');

    expect(isAdminEmail(undefined)).toBe(false);
    expect(isAdminEmail(null)).toBe(false);
    expect(isAdminEmail('')).toBe(false);
  });
});

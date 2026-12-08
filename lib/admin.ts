/**
 * Shared-secret guard for the admin API. The admin password is configured
 * via the ADMIN_PASSWORD env variable. Fails closed: if no password is
 * configured, every check fails.
 */
export function isAdminPasswordValid(
  password: string | undefined
): boolean {
  const configured = process.env['ADMIN_PASSWORD'];
  if (!configured) {
    return false;
  }
  return typeof password === 'string' && password.length > 0 && password === configured;
}

import type { VercelRequest } from '@vercel/node';

/**
 * Simple shared-secret guard for the admin API. The admin password is
 * configured via the ADMIN_PASSWORD env variable (never commit a real one).
 * Fails closed: if no password is configured, every check fails.
 */
export function isAdminRequest(request: VercelRequest): boolean {
  const configured = process.env['ADMIN_PASSWORD'];
  if (!configured) {
    return false;
  }
  const provided = request.headers['x-admin-password'];
  const password = Array.isArray(provided) ? provided[0] : provided;
  return typeof password === 'string' && password.length > 0 && password === configured;
}

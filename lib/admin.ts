/**
 * Admin access is granted to signed-in users whose email is listed in the
 * ADMIN_EMAILS env variable (comma-separated, e.g.
 * "boss@example.com, manager@example.com"). Anonymous sessions use
 * placeholder emails and can never match.
 *
 * Reads the env through `globalThis` so this module stays import-safe
 * without Node types (it fails closed when no env is present).
 */
export function isAdminEmail(email: string | undefined | null): boolean {
  if (!email) {
    return false;
  }
  const env = (
    globalThis as {
      process?: { env?: Record<string, string | undefined> };
    }
  ).process?.env;
  const allowed = (env?.['ADMIN_EMAILS'] ?? '')
    .split(',')
    .map((entry: string) => entry.trim().toLowerCase())
    .filter((entry: string) => entry.length > 0);
  return allowed.includes(email.toLowerCase());
}

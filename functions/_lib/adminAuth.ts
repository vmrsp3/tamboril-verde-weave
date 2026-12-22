import { isHttpsRequest, jsonResponse, PagesEnv } from './env';
import { signSessionToken, timingSafeEqualStr, verifySessionToken } from './crypto';

export const ADMIN_COOKIE_NAME = 'tamboril_admin_session';
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

const ipEncoder = new TextEncoder();

export async function hashClientIp(request: Request, env: PagesEnv): Promise<string> {
  const cfIp = request.headers.get('CF-Connecting-IP')?.trim();
  const forwarded = request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim();
  const rawIp = cfIp || forwarded || 'unknown';
  const pepper = env.SITE_ENCRYPTION_KEY || 'tamboril-admin-rate-limit';
  const digest = await crypto.subtle.digest('SHA-256', ipEncoder.encode(`${rawIp}:${pepper}`));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function checkAdminLoginRateLimit(
  db: D1Database,
  ipHash: string,
  nowMs = Date.now(),
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const row = await db
    .prepare('SELECT failed_count, locked_until FROM admin_login_attempts WHERE ip_hash = ?1')
    .bind(ipHash)
    .first<{ failed_count: number; locked_until: string | null }>();

  if (!row || !row.locked_until) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const lockedUntilMs = Date.parse(row.locked_until);
  if (Number.isFinite(lockedUntilMs) && lockedUntilMs > nowMs) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((lockedUntilMs - nowMs) / 1000)),
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export async function recordAdminLoginFailure(
  db: D1Database,
  ipHash: string,
  nowMs = Date.now(),
): Promise<{ failedCount: number; lockedUntil: string | null }> {
  const existing = await db
    .prepare('SELECT failed_count, locked_until FROM admin_login_attempts WHERE ip_hash = ?1')
    .bind(ipHash)
    .first<{ failed_count: number; locked_until: string | null }>();

  const prevExpired =
    existing?.locked_until && Number.isFinite(Date.parse(existing.locked_until))
      ? Date.parse(existing.locked_until) <= nowMs
      : false;
  const nextCount = prevExpired ? 1 : (existing?.failed_count ?? 0) + 1;
  const lockedUntil = nextCount >= MAX_FAILED_ATTEMPTS ? new Date(nowMs + LOCKOUT_MS).toISOString() : null;
  const nowIso = new Date(nowMs).toISOString();

  await db
    .prepare(
      `INSERT INTO admin_login_attempts (ip_hash, failed_count, locked_until, updated_at)
       VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT(ip_hash) DO UPDATE SET
         failed_count = excluded.failed_count,
         locked_until = excluded.locked_until,
         updated_at = excluded.updated_at`,
    )
    .bind(ipHash, nextCount, lockedUntil, nowIso)
    .run();

  return { failedCount: nextCount, lockedUntil };
}

export async function clearAdminLoginFailures(db: D1Database, ipHash: string): Promise<void> {
  await db.prepare('DELETE FROM admin_login_attempts WHERE ip_hash = ?1').bind(ipHash).run();
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  const map: Record<string, string> = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) map[key] = decodeURIComponent(val);
  }
  return map;
}

export function getAdminSigningSecret(env: PagesEnv): string {
  return env.SITE_ENCRYPTION_KEY || env.SITE_ADMIN_PASSWORD || '';
}

export function buildAdminSessionCookie(token: string, request: Request, maxAgeSec = 60 * 60 * 12): string {
  const secureAttr = isHttpsRequest(request) ? '; Secure' : '';
  return `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSec}${secureAttr}`;
}

export function buildClearAdminCookie(request: Request): string {
  const secureAttr = isHttpsRequest(request) ? '; Secure' : '';
  return `${ADMIN_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secureAttr}`;
}

export function verifyAdminPassword(candidate: string, env: PagesEnv): { ok: boolean; configured: boolean } {
  const expected = (env.SITE_ADMIN_PASSWORD || '').trim();
  if (!expected) {
    return { ok: false, configured: false };
  }
  return { ok: timingSafeEqualStr(candidate.trim(), expected), configured: true };
}

export async function createAdminSessionCookie(request: Request, env: PagesEnv): Promise<string> {
  const secret = getAdminSigningSecret(env);
  if (!secret) {
    throw new Error('SITE_ADMIN_PASSWORD ou SITE_ENCRYPTION_KEY não configurada no ambiente.');
  }
  const token = await signSessionToken(secret);
  return buildAdminSessionCookie(token, request);
}

export async function isAdminAuthenticated(request: Request, env: PagesEnv): Promise<boolean> {
  const secret = getAdminSigningSecret(env);
  if (!secret) return false;
  const cookies = parseCookies(request.headers.get('Cookie'));
  const token = cookies[ADMIN_COOKIE_NAME];
  if (!token) return false;
  return verifySessionToken(token, secret);
}

export async function requireAdminSession(request: Request, env: PagesEnv): Promise<Response | null> {
  if (!env.SITE_ADMIN_PASSWORD) {
    return jsonResponse(
      { ok: false, error: 'Autenticação administrativa indisponível no servidor.' },
      503,
    );
  }
  const authenticated = await isAdminAuthenticated(request, env);
  if (!authenticated) {
    return jsonResponse({ ok: false, error: 'Sessão administrativa ausente ou expirada.' }, 401);
  }
  return null;
}

import { isHttpsRequest, jsonResponse, PagesEnv } from './env';
import { signSessionToken, timingSafeEqualStr, verifySessionToken } from './crypto';

export const ADMIN_COOKIE_NAME = 'tamboril_admin_session';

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
      { ok: false, error: 'SITE_ADMIN_PASSWORD não configurada nas variáveis do servidor (.dev.vars ou Cloudflare Secrets).' },
      503,
    );
  }
  const authenticated = await isAdminAuthenticated(request, env);
  if (!authenticated) {
    return jsonResponse({ ok: false, error: 'Sessão administrativa ausente ou expirada.' }, 401);
  }
  return null;
}

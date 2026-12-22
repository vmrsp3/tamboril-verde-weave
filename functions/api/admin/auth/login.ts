import {
  checkAdminLoginRateLimit,
  clearAdminLoginFailures,
  createAdminSessionCookie,
  hashClientIp,
  recordAdminLoginFailure,
  verifyAdminPassword,
} from '../../../_lib/adminAuth';
import { jsonResponse, PagesEnv } from '../../../_lib/env';

export async function handleAdminLogin(request: Request, env: PagesEnv): Promise<Response> {
  const ipHash = await hashClientIp(request, env);
  const rateLimit = await checkAdminLoginRateLimit(env.DB, ipHash);

  if (!rateLimit.allowed) {
    return jsonResponse(
      { ok: false, error: 'Muitas tentativas inválidas. Aguarde alguns minutos e tente novamente.' },
      429,
      { 'Retry-After': String(rateLimit.retryAfterSeconds) },
    );
  }

  let body: { password?: string };
  try {
    body = (await request.json()) as { password?: string };
  } catch {
    return jsonResponse({ ok: false, error: 'Corpo JSON inválido.' }, 400);
  }

  const password = typeof body.password === 'string' ? body.password : '';
  const result = verifyAdminPassword(password, env);

  if (!result.configured) {
    return jsonResponse(
      { ok: false, error: 'Autenticação administrativa indisponível no servidor.' },
      503,
    );
  }

  if (!result.ok) {
    await recordAdminLoginFailure(env.DB, ipHash);
    return jsonResponse({ ok: false, error: 'Credenciais inválidas.' }, 401);
  }

  await clearAdminLoginFailures(env.DB, ipHash);
  const cookie = await createAdminSessionCookie(request, env);
  return jsonResponse({ ok: true, authenticated: true }, 200, { 'Set-Cookie': cookie });
}

export const onRequestPost: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleAdminLogin(request, env);
};

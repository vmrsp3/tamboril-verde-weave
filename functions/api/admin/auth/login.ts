import { createAdminSessionCookie, verifyAdminPassword } from '../../../_lib/adminAuth';
import { jsonResponse, PagesEnv } from '../../../_lib/env';

export async function handleAdminLogin(request: Request, env: PagesEnv): Promise<Response> {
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
      {
        ok: false,
        configured: false,
        error: 'SITE_ADMIN_PASSWORD não configurada nas variáveis do servidor (.dev.vars ou Cloudflare Secrets).',
      },
      503,
    );
  }

  if (!result.ok) {
    return jsonResponse({ ok: false, configured: true, error: 'Senha administrativa incorreta.' }, 401);
  }

  const cookie = await createAdminSessionCookie(request, env);
  return jsonResponse({ ok: true, authenticated: true }, 200, { 'Set-Cookie': cookie });
}

export const onRequestPost: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleAdminLogin(request, env);
};

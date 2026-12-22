import { isAdminAuthenticated } from '../../../_lib/adminAuth';
import { jsonResponse, PagesEnv } from '../../../_lib/env';

export async function handleAdminMe(request: Request, env: PagesEnv): Promise<Response> {
  const configured = Boolean(env.SITE_ADMIN_PASSWORD);
  const authenticated = configured ? await isAdminAuthenticated(request, env) : false;

  // Não expõe estado interno de configuração (configured/encryption_configured) a visitantes anônimos.
  if (!authenticated) {
    return jsonResponse({ authenticated: false }, 200);
  }

  return jsonResponse(
    {
      authenticated: true,
      configured,
      encryption_configured: Boolean(env.SITE_ENCRYPTION_KEY),
    },
    200,
  );
}

export const onRequestGet: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleAdminMe(request, env);
};

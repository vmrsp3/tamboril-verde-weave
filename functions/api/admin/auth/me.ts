import { isAdminAuthenticated } from '../../../_lib/adminAuth';
import { jsonResponse, PagesEnv } from '../../../_lib/env';

export const onRequestGet: PagesFunction<PagesEnv> = async ({ request, env }) => {
  const configured = Boolean(env.SITE_ADMIN_PASSWORD);
  const encryptionConfigured = Boolean(env.SITE_ENCRYPTION_KEY);
  const authenticated = configured ? await isAdminAuthenticated(request, env) : false;

  return jsonResponse(
    {
      authenticated,
      configured,
      encryption_configured: encryptionConfigured,
    },
    200,
  );
};

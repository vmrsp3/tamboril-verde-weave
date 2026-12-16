import { buildClearAdminCookie } from '../../../_lib/adminAuth';
import { jsonResponse, PagesEnv } from '../../../_lib/env';

export const onRequestPost: PagesFunction<PagesEnv> = async ({ request }) => {
  const clearCookie = buildClearAdminCookie(request);
  return jsonResponse({ ok: true, authenticated: false }, 200, { 'Set-Cookie': clearCookie });
};

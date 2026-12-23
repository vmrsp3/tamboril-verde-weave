import { EncriptaSettingKey } from '../../../../src/types/encripta';
import { requireAdminSession } from '../../../_lib/adminAuth';
import { jsonResponse, PagesEnv } from '../../../_lib/env';
import { getMaskedSettingsForAdmin, saveSettingsPatch } from '../../../_lib/settings';

export async function handleGetAdminSettings(request: Request, env: PagesEnv): Promise<Response> {
  const authError = await requireAdminSession(request, env);
  if (authError) return authError;

  const settings = await getMaskedSettingsForAdmin(env.DB, env);
  const origin = new URL(request.url).origin;

  return jsonResponse(
    {
      ok: true,
      webhook_endpoint_url: `${origin}/api/webhooks/encripta/catalog`,
      payment_webhook_endpoint_url: `${origin}/api/webhooks/payments`,
      encryption_key_configured: Boolean(env.SITE_ENCRYPTION_KEY),
      settings,
    },
    200,
  );
}

export async function handlePostAdminSettings(request: Request, env: PagesEnv): Promise<Response> {
  const authError = await requireAdminSession(request, env);
  if (authError) return authError;

  let body: { settings?: Partial<Record<EncriptaSettingKey, string>> } | Partial<Record<EncriptaSettingKey, string>>;
  try {
    body = (await request.json()) as { settings?: Partial<Record<EncriptaSettingKey, string>> };
  } catch {
    return jsonResponse({ ok: false, error: 'Corpo JSON inválido.' }, 400);
  }

  const patch =
    body && typeof body === 'object' && 'settings' in body && body.settings
      ? body.settings
      : (body as Partial<Record<EncriptaSettingKey, string>>);

  const result = await saveSettingsPatch(env.DB, env, patch, 'admin');
  if (result.errors.length > 0) {
    return jsonResponse(
      {
        ok: false,
        error: result.errors.map((e) => `${e.key}: ${e.message}`).join(' | '),
        errors: result.errors,
      },
      400,
    );
  }

  const updated = await getMaskedSettingsForAdmin(env.DB, env);
  return jsonResponse({ ok: true, saved_keys: result.savedKeys, settings: updated }, 200);
}

export const onRequestGet: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleGetAdminSettings(request, env);
};

export const onRequestPost: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handlePostAdminSettings(request, env);
};

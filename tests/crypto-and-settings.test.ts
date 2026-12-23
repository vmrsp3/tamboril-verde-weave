import { describe, it, expect } from 'vitest';
import {
  computeHmacSha256Hex,
  decryptSecret,
  encryptSecret,
  timingSafeEqualStr,
  verifyEncriptaSignature,
} from '../functions/_lib/crypto';
import { PagesEnv } from '../functions/_lib/env';
import {
  getAllSettings,
  getMaskedSettingsForAdmin,
  saveSettingsPatch,
} from '../functions/_lib/settings';
import { createTestD1Database } from './helpers/mockD1';

describe('Crypto & Site Integration Settings (D1)', () => {
  const masterKey = 'chave-mestra-super-secreta-aes-256-gcm-tamboril';

  it('cifra e decifra segredos com AES-256-GCM e falha com chave errada', async () => {
    const plain = 'enc_cat_secret_abc123_xyz789';
    const encrypted = await encryptSecret(plain, masterKey);

    expect(encrypted.startsWith('enc:v1:')).toBe(true);
    expect(encrypted).not.toContain(plain);

    const decrypted = await decryptSecret(encrypted, masterKey);
    expect(decrypted).toBe(plain);

    await expect(decryptSecret(encrypted, 'outra-chave-completamente-diferente')).rejects.toThrow();
  });

  it('valida assinatura HMAC-SHA256 e bloqueia replay > 300s ou assinatura adulterada', async () => {
    const secret = 'enc_whsec_test_99999';
    const rawBody = '{"event":"integration.ping"}';
    const now = 1_750_000_000;
    const validHex = await computeHmacSha256Hex(secret, `${now}.${rawBody}`);

    const okRes = await verifyEncriptaSignature({
      secret,
      timestampHeader: String(now),
      rawBody,
      signatureHeader: `v1=${validHex}`,
      nowUnixSeconds: now + 10,
    });
    expect(okRes.ok).toBe(true);

    const expiredRes = await verifyEncriptaSignature({
      secret,
      timestampHeader: String(now - 305),
      rawBody,
      signatureHeader: `v1=${validHex}`,
      nowUnixSeconds: now,
    });
    expect(expiredRes.ok).toBe(false);
    expect(expiredRes.reason).toBe('timestamp_expired');

    const badSigRes = await verifyEncriptaSignature({
      secret,
      timestampHeader: String(now),
      rawBody,
      signatureHeader: `v1=${'0'.repeat(64)}`,
      nowUnixSeconds: now,
    });
    expect(badSigRes.ok).toBe(false);
    expect(badSigRes.reason).toBe('invalid_signature');

    expect(timingSafeEqualStr('abc', 'abc')).toBe(true);
    expect(timingSafeEqualStr('abc', 'abd')).toBe(false);
  });

  it('persiste todas as 15 variáveis da Seção 1 no D1 e mascara segredos ao listar para o Admin', async () => {
    const db = createTestD1Database();
    const env: PagesEnv = { DB: db, SITE_ENCRYPTION_KEY: masterKey, SITE_ADMIN_PASSWORD: 'admin' };

    const siteUuid = '11111111-1111-4111-8111-111111111111';
    const orgUuid = '22222222-2222-4222-8222-222222222222';

    const saveRes = await saveSettingsPatch(db, env, {
      ENCRIPTA_API_BASE_URL: 'https://demo.supabase.co/functions/v1/site-catalog-api/',
      ENCRIPTA_SITE_ID: siteUuid,
      ENCRIPTA_ORG_ID: orgUuid,
      ENCRIPTA_CATALOG_API_KEY: 'enc_cat_12345678abcd',
      ENCRIPTA_WEBHOOK_SIGNING_SECRET: 'enc_whsec_98765432efgh',
      ENCRIPTA_SYNC_MODE: 'hybrid',
      ENCRIPTA_WEBHOOK_AUTH_TOKEN: 'bearer_secret_token_99',
      ENCRIPTA_WEBHOOK_CUSTOM_HEADER_NAME: 'X-Site-Token',
      ENCRIPTA_ORDERS_WEBHOOK_URL: 'https://demo.supabase.co/functions/v1/ecommerce-webhook',
      ENCRIPTA_CACHE_TTL_SECONDS: '180',
      ENCRIPTA_STORE_CURRENCY: 'brl',
      ENCRIPTA_STORE_LOCALE: 'pt-BR',
      ENCRIPTA_PROMOTIONS_API_URL: 'https://demo.supabase.co/functions/v1/promotions-manager',
      ENCRIPTA_SHIPPING_ORIGIN_ZIP: '76200-000',
      ENCRIPTA_CHECKOUT_MODE: 'native_checkout',
      PAYMENT_PROVIDER_API_KEY: 'pay_live_secret_9988',
    });

    expect(saveRes.errors).toHaveLength(0);
    expect(saveRes.savedKeys).toHaveLength(16);

    // Server-side recebe os segredos descriptografados
    const plain = await getAllSettings(db, env);
    expect(plain.ENCRIPTA_API_BASE_URL).toBe('https://demo.supabase.co/functions/v1/site-catalog-api');
    expect(plain.ENCRIPTA_CATALOG_API_KEY).toBe('enc_cat_12345678abcd');
    expect(plain.PAYMENT_PROVIDER_API_KEY).toBe('pay_live_secret_9988');
    expect(plain.ENCRIPTA_SHIPPING_ORIGIN_ZIP).toBe('76200000');
    expect(plain.ENCRIPTA_STORE_CURRENCY).toBe('BRL');

    // Admin GET recebe mascarado (zero vazamento)
    const masked = await getMaskedSettingsForAdmin(db, env);
    expect(masked).toHaveLength(22);
    const catKeyMasked = masked.find((m) => m.key === 'ENCRIPTA_CATALOG_API_KEY');
    expect(catKeyMasked?.value).toBe('enc_cat_••••abcd');
    expect(catKeyMasked?.value).not.toContain('12345678');
    const payKeyMasked = masked.find((m) => m.key === 'PAYMENT_PROVIDER_API_KEY');
    expect(payKeyMasked?.value).toBe('pay_••••9988');
    expect(payKeyMasked?.value).not.toContain('secret');
  });
});

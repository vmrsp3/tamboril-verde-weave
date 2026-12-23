import {
  ENCRIPTA_SETTING_KEYS,
  ENCRIPTA_SETTINGS_META,
  EncriptaCheckoutMode,
  EncriptaSettingKey,
  EncriptaSettingsMap,
  EncriptaSyncMode,
  MaskedSettingItem,
} from '../../src/types/encripta';
import { decryptSecret, encryptSecret } from './crypto';
import { PagesEnv } from './env';

interface SettingRow {
  key: string;
  value_encrypted: string;
  is_secret: number;
  updated_at: string;
  updated_by: string;
}

const META_BY_KEY = new Map(ENCRIPTA_SETTINGS_META.map((m) => [m.key, m]));
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function getDefaultSettingsMap(): EncriptaSettingsMap {
  const out = {} as EncriptaSettingsMap;
  for (const meta of ENCRIPTA_SETTINGS_META) {
    out[meta.key] = meta.defaultValue;
  }
  return out;
}

export function maskSecretValue(key: EncriptaSettingKey, rawValue: string): string {
  if (!rawValue) return '';
  if (rawValue.length <= 8) return '••••••••';
  if (key === 'ENCRIPTA_CATALOG_API_KEY' && rawValue.startsWith('enc_cat_')) {
    return `enc_cat_••••${rawValue.slice(-4)}`;
  }
  if (key === 'ENCRIPTA_WEBHOOK_SIGNING_SECRET' && rawValue.startsWith('enc_whsec_')) {
    return `enc_whsec_••••${rawValue.slice(-4)}`;
  }
  return `${rawValue.slice(0, 4)}••••${rawValue.slice(-4)}`;
}

export async function getAllSettings(db: D1Database, env: PagesEnv): Promise<EncriptaSettingsMap> {
  const defaults = getDefaultSettingsMap();
  const res = await db
    .prepare('SELECT key, value_encrypted, is_secret, updated_at, updated_by FROM site_integration_settings')
    .all<SettingRow>();

  for (const row of res.results || []) {
    const key = row.key as EncriptaSettingKey;
    const meta = META_BY_KEY.get(key);
    if (!meta) continue;

    if (row.is_secret === 1 && row.value_encrypted.startsWith('enc:v1:')) {
      if (!env.SITE_ENCRYPTION_KEY) {
        continue;
      }
      try {
        defaults[key] = await decryptSecret(row.value_encrypted, env.SITE_ENCRYPTION_KEY);
      } catch {
        // Evita quebrar leitura se a chave mestra foi rotacionada; operador pode regravar no /admin.
        defaults[key] = '';
      }
    } else {
      defaults[key] = row.value_encrypted;
    }
  }

  return defaults;
}

export async function getMaskedSettingsForAdmin(
  db: D1Database,
  env: PagesEnv,
): Promise<MaskedSettingItem[]> {
  const res = await db
    .prepare('SELECT key, value_encrypted, is_secret, updated_at, updated_by FROM site_integration_settings')
    .all<SettingRow>();
  const rowMap = new Map((res.results || []).map((r) => [r.key, r]));

  const items: MaskedSettingItem[] = [];
  for (const meta of ENCRIPTA_SETTINGS_META) {
    const row = rowMap.get(meta.key);
    let plain = meta.defaultValue;
    let hasValue = Boolean(meta.defaultValue);

    if (row) {
      if (meta.isSecret && row.value_encrypted.startsWith('enc:v1:')) {
        if (env.SITE_ENCRYPTION_KEY) {
          try {
            plain = await decryptSecret(row.value_encrypted, env.SITE_ENCRYPTION_KEY);
            hasValue = Boolean(plain);
          } catch {
            plain = '';
            hasValue = false;
          }
        } else {
          plain = '';
          hasValue = false;
        }
      } else {
        plain = row.value_encrypted;
        hasValue = Boolean(plain);
      }
    }

    items.push({
      ...meta,
      value: meta.isSecret ? maskSecretValue(meta.key, plain) : plain,
      hasValue,
      updatedAt: row?.updated_at,
      updatedBy: row?.updated_by,
    });
  }

  return items;
}

export interface SettingsValidationError {
  key: EncriptaSettingKey;
  message: string;
}

export function validateSettingsPatch(
  patch: Partial<Record<EncriptaSettingKey, string>>,
): { normalized: Partial<Record<EncriptaSettingKey, string>>; errors: SettingsValidationError[] } {
  const normalized: Partial<Record<EncriptaSettingKey, string>> = {};
  const errors: SettingsValidationError[] = [];

  for (const rawKey of Object.keys(patch)) {
    if (!ENCRIPTA_SETTING_KEYS.includes(rawKey as EncriptaSettingKey)) {
      continue;
    }
    const key = rawKey as EncriptaSettingKey;
    const rawVal = patch[key];
    if (typeof rawVal !== 'string') continue;

    // Se o usuário enviou o valor mascarado sem alterar no formulário, ignora atualização do segredo.
    if (META_BY_KEY.get(key)?.isSecret && rawVal.includes('••••')) {
      continue;
    }

    const val = rawVal.trim();

    if (
      (key === 'ENCRIPTA_API_BASE_URL' ||
        key === 'ENCRIPTA_ORDERS_WEBHOOK_URL' ||
        key === 'ENCRIPTA_PROMOTIONS_API_URL' ||
        key === 'SHIPPING_PROVIDER_API_URL' ||
        key === 'PAYMENT_PROVIDER_API_URL') &&
      val
    ) {
      try {
        const parsed = new URL(val);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
          errors.push({ key, message: 'URL deve iniciar com https:// ou http://.' });
          continue;
        }
        normalized[key] = val.replace(/\/+$/, '');
      } catch {
        errors.push({ key, message: 'URL inválida.' });
      }
      continue;
    }

    if ((key === 'ENCRIPTA_SITE_ID' || key === 'ENCRIPTA_ORG_ID') && val) {
      if (!UUID_REGEX.test(val)) {
        errors.push({ key, message: 'Deve ser um UUID válido.' });
        continue;
      }
      normalized[key] = val.toLowerCase();
      continue;
    }

    if (key === 'ENCRIPTA_SYNC_MODE' && val) {
      const allowed: EncriptaSyncMode[] = ['hybrid', 'pull', 'push'];
      if (!allowed.includes(val as EncriptaSyncMode)) {
        errors.push({ key, message: 'Modo de sincronização deve ser hybrid, pull ou push.' });
        continue;
      }
      normalized[key] = val;
      continue;
    }

    if (key === 'ENCRIPTA_CHECKOUT_MODE' && val) {
      const allowed: EncriptaCheckoutMode[] = ['catalog_only', 'whatsapp_quote', 'native_checkout'];
      if (!allowed.includes(val as EncriptaCheckoutMode)) {
        errors.push({ key, message: 'Modo de conversão deve ser catalog_only, whatsapp_quote ou native_checkout.' });
        continue;
      }
      normalized[key] = val;
      continue;
    }

    if (key === 'ENCRIPTA_CACHE_TTL_SECONDS' && val) {
      const num = Number(val);
      if (!Number.isFinite(num) || num < 10 || num > 3600) {
        errors.push({ key, message: 'TTL deve estar entre 10 e 3600 segundos.' });
        continue;
      }
      normalized[key] = String(Math.round(num));
      continue;
    }

    if (key === 'ENCRIPTA_SHIPPING_ORIGIN_ZIP' && val) {
      const digits = val.replace(/\D/g, '');
      if (digits.length !== 8) {
        errors.push({ key, message: 'CEP de origem deve conter 8 dígitos.' });
        continue;
      }
      normalized[key] = digits;
      continue;
    }

    if (key === 'ENCRIPTA_STORE_CURRENCY' && val) {
      normalized[key] = val.toUpperCase();
      continue;
    }

    normalized[key] = val;
  }

  return { normalized, errors };
}

export async function saveSettingsPatch(
  db: D1Database,
  env: PagesEnv,
  patch: Partial<Record<EncriptaSettingKey, string>>,
  updatedBy = 'admin',
): Promise<{ savedKeys: EncriptaSettingKey[]; errors: SettingsValidationError[] }> {
  const { normalized, errors } = validateSettingsPatch(patch);
  if (errors.length > 0) {
    return { savedKeys: [], errors };
  }

  const keys = Object.keys(normalized) as EncriptaSettingKey[];
  if (keys.length === 0) {
    return { savedKeys: [], errors: [] };
  }

  const nowIso = new Date().toISOString();
  const savedKeys: EncriptaSettingKey[] = [];

  for (const key of keys) {
    const meta = META_BY_KEY.get(key);
    if (!meta) continue;
    const plain = normalized[key] ?? '';

    let storedValue = plain;
    if (meta.isSecret && plain) {
      if (!env.SITE_ENCRYPTION_KEY) {
        return {
          savedKeys: [],
          errors: [
            {
              key,
              message: 'SITE_ENCRYPTION_KEY não configurada no servidor para cifrar segredos no D1.',
            },
          ],
        };
      }
      storedValue = await encryptSecret(plain, env.SITE_ENCRYPTION_KEY);
    }

    await db
      .prepare(
        `INSERT INTO site_integration_settings (key, value_encrypted, is_secret, updated_at, updated_by)
         VALUES (?1, ?2, ?3, ?4, ?5)
         ON CONFLICT(key) DO UPDATE SET
           value_encrypted = excluded.value_encrypted,
           is_secret = excluded.is_secret,
           updated_at = excluded.updated_at,
           updated_by = excluded.updated_by`,
      )
      .bind(key, storedValue, meta.isSecret ? 1 : 0, nowIso, updatedBy)
      .run();

    savedKeys.push(key);
  }

  return { savedKeys, errors: [] };
}

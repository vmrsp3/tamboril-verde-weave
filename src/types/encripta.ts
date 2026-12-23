// Contratos Canônicos Padrão-Ouro da Integração TamborilArt <-> Sistema Encripta (PLANO-202 / PLANO-010)
// Arquivo puro sem dependências de Browser ou Node para uso compartilhado entre src/ e functions/.

export const ENCRIPTA_SETTING_KEYS = [
  'ENCRIPTA_API_BASE_URL',
  'ENCRIPTA_SITE_ID',
  'ENCRIPTA_ORG_ID',
  'ENCRIPTA_CATALOG_API_KEY',
  'ENCRIPTA_WEBHOOK_SIGNING_SECRET',
  'ENCRIPTA_SYNC_MODE',
  'ENCRIPTA_WEBHOOK_AUTH_TOKEN',
  'ENCRIPTA_WEBHOOK_CUSTOM_HEADER_NAME',
  'ENCRIPTA_ORDERS_WEBHOOK_URL',
  'ENCRIPTA_CACHE_TTL_SECONDS',
  'ENCRIPTA_STORE_CURRENCY',
  'ENCRIPTA_STORE_LOCALE',
  'ENCRIPTA_PROMOTIONS_API_URL',
  'ENCRIPTA_SHIPPING_ORIGIN_ZIP',
  'ENCRIPTA_CHECKOUT_MODE',
  'SHIPPING_PROVIDER_API_URL',
  'SHIPPING_PROVIDER_API_KEY',
  'PAYMENT_PROVIDER_NAME',
  'PAYMENT_PROVIDER_API_URL',
  'PAYMENT_PROVIDER_API_KEY',
  'PAYMENT_WEBHOOK_SIGNING_SECRET',
  'PAYMENT_WEBHOOK_AUTH_TOKEN',
] as const;

export type EncriptaSettingKey = (typeof ENCRIPTA_SETTING_KEYS)[number];
export type EncriptaSyncMode = 'hybrid' | 'pull' | 'push';
export type EncriptaCheckoutMode = 'catalog_only' | 'whatsapp_quote' | 'native_checkout';
export type EncriptaSettingStatus = 'active' | 'anticipated';

export interface EncriptaSettingMeta {
  key: EncriptaSettingKey;
  label: string;
  required: string;
  status: EncriptaSettingStatus;
  isSecret: boolean;
  group: 'connection' | 'webhook' | 'orders' | 'store' | 'anticipated' | 'payments_shipping';
  description: string;
  placeholder: string;
  defaultValue: string;
}

export const ENCRIPTA_SETTINGS_META: EncriptaSettingMeta[] = [
  {
    key: 'ENCRIPTA_API_BASE_URL',
    label: 'URL Base da Pull API Encripta',
    required: 'Sim',
    status: 'active',
    isSecret: false,
    group: 'connection',
    description: 'URL base da Pull API do Encripta (ex.: https://<projeto>.supabase.co/functions/v1/site-catalog-api).',
    placeholder: 'https://seu-projeto.supabase.co/functions/v1/site-catalog-api',
    defaultValue: '',
  },
  {
    key: 'ENCRIPTA_SITE_ID',
    label: 'ID da Conexão do Site (Site ID)',
    required: 'Sim',
    status: 'active',
    isSecret: false,
    group: 'connection',
    description: 'UUID da conexão do site gerado no Encripta (usado para validar X-Encripta-Site-Id e site_id).',
    placeholder: '00000000-0000-0000-0000-000000000000',
    defaultValue: '',
  },
  {
    key: 'ENCRIPTA_ORG_ID',
    label: 'ID da Organização (Org ID)',
    required: 'Sim (p/ pedidos)',
    status: 'active',
    isSecret: false,
    group: 'orders',
    description: 'UUID da organização no Encripta usado no envio de pedidos ao ecommerce-webhook?org_id=...',
    placeholder: '00000000-0000-0000-0000-000000000000',
    defaultValue: '',
  },
  {
    key: 'ENCRIPTA_CATALOG_API_KEY',
    label: 'Chave da Pull API (Catalog API Key)',
    required: 'Sim (Pull/Híbrido)',
    status: 'active',
    isSecret: true,
    group: 'connection',
    description: 'Chave secreta (enc_cat_...) enviada server-side em X-API-Key nas leituras do catálogo.',
    placeholder: 'enc_cat_...',
    defaultValue: '',
  },
  {
    key: 'ENCRIPTA_WEBHOOK_SIGNING_SECRET',
    label: 'Segredo de Assinatura HMAC (Webhook)',
    required: 'Sim (Push/Híbrido)',
    status: 'active',
    isSecret: true,
    group: 'webhook',
    description: 'Segredo (enc_whsec_...) usado para validar assinatura HMAC-SHA256 dos webhooks recebidos e pedidos enviados.',
    placeholder: 'enc_whsec_...',
    defaultValue: '',
  },
  {
    key: 'ENCRIPTA_SYNC_MODE',
    label: 'Modo de Sincronização',
    required: 'Sim',
    status: 'active',
    isSecret: false,
    group: 'connection',
    description: 'Modo operacional do site: hybrid (recomendado), pull ou push.',
    placeholder: 'hybrid',
    defaultValue: 'hybrid',
  },
  {
    key: 'ENCRIPTA_WEBHOOK_AUTH_TOKEN',
    label: 'Token Adicional do Webhook Receptor',
    required: 'Opcional',
    status: 'active',
    isSecret: true,
    group: 'webhook',
    description: 'Token opcional exigido no Authorization: Bearer ou no header customizado do receptor de webhooks.',
    placeholder: 'Opcional',
    defaultValue: '',
  },
  {
    key: 'ENCRIPTA_WEBHOOK_CUSTOM_HEADER_NAME',
    label: 'Header Customizado do Webhook',
    required: 'Opcional',
    status: 'active',
    isSecret: false,
    group: 'webhook',
    description: 'Nome do header customizado opcional (ex.: X-Site-Token) quando não usar Bearer no token adicional.',
    placeholder: 'X-Site-Token',
    defaultValue: '',
  },
  {
    key: 'ENCRIPTA_ORDERS_WEBHOOK_URL',
    label: 'URL de Webhook de Pedidos (Encripta)',
    required: 'Sim (c/ checkout)',
    status: 'active',
    isSecret: false,
    group: 'orders',
    description: 'URL de destino dos pedidos fechados no site (.../functions/v1/ecommerce-webhook?org_id=<ORG_ID>).',
    placeholder: 'https://seu-projeto.supabase.co/functions/v1/ecommerce-webhook',
    defaultValue: '',
  },
  {
    key: 'ENCRIPTA_CACHE_TTL_SECONDS',
    label: 'TTL do Cache Local (segundos)',
    required: 'Recomendada',
    status: 'active',
    isSecret: false,
    group: 'store',
    description: 'Tempo de cache local do catálogo no site em segundos (padrão sugerido: 60 a 300s) + ETag.',
    placeholder: '120',
    defaultValue: '120',
  },
  {
    key: 'ENCRIPTA_STORE_CURRENCY',
    label: 'Moeda da Vitrine',
    required: 'Recomendada',
    status: 'active',
    isSecret: false,
    group: 'store',
    description: 'Código ISO da moeda padrão exibida na loja (BRL).',
    placeholder: 'BRL',
    defaultValue: 'BRL',
  },
  {
    key: 'ENCRIPTA_STORE_LOCALE',
    label: 'Locale de Formatação',
    required: 'Recomendada',
    status: 'active',
    isSecret: false,
    group: 'store',
    description: 'Locale de formatação de preços e datas (pt-BR).',
    placeholder: 'pt-BR',
    defaultValue: 'pt-BR',
  },
  {
    key: 'ENCRIPTA_PROMOTIONS_API_URL',
    label: 'URL de Validação de Cupons / Promoções',
    required: 'Opcional',
    status: 'anticipated',
    isSecret: false,
    group: 'anticipated',
    description: 'Endpoint público de validação de cupons/promoções por X-API-Key (futuro /v1/promotions/validate).',
    placeholder: 'https://seu-projeto.supabase.co/functions/v1/promotions-manager/validate',
    defaultValue: '',
  },
  {
    key: 'ENCRIPTA_SHIPPING_ORIGIN_ZIP',
    label: 'CEP de Origem da Expedição',
    required: 'Opcional',
    status: 'anticipated',
    isSecret: false,
    group: 'anticipated',
    description: 'CEP de origem do ateliê/expedição (8 dígitos) para cálculo de frete no checkout.',
    placeholder: '76200000',
    defaultValue: '76200000',
  },
  {
    key: 'ENCRIPTA_CHECKOUT_MODE',
    label: 'Modo de Conversão da Vitrine',
    required: 'Opcional',
    status: 'anticipated',
    isSecret: false,
    group: 'anticipated',
    description: 'Controla o fluxo comercial dos botões: catalog_only | whatsapp_quote | native_checkout.',
    placeholder: 'native_checkout',
    defaultValue: 'native_checkout',
  },
  {
    key: 'SHIPPING_PROVIDER_API_URL',
    label: 'URL do Provedor Externo de Frete',
    required: 'Opcional',
    status: 'active',
    isSecret: false,
    group: 'payments_shipping',
    description: 'Endpoint opcional de cotação externa de frete (POST). Se vazio, tenta auto-descoberta via /v1/manifest ou usa cálculo local server-side.',
    placeholder: 'https://seu-projeto.supabase.co/functions/v1/site-catalog-api/v1/shipping/quote',
    defaultValue: '',
  },
  {
    key: 'SHIPPING_PROVIDER_API_KEY',
    label: 'Chave da API de Frete',
    required: 'Opcional',
    status: 'active',
    isSecret: true,
    group: 'payments_shipping',
    description: 'Chave secreta do provedor de frete. Se vazia, reutiliza ENCRIPTA_CATALOG_API_KEY.',
    placeholder: 'Opcional',
    defaultValue: '',
  },
  {
    key: 'PAYMENT_PROVIDER_NAME',
    label: 'Identificador do Gateway de Pagamento',
    required: 'Opcional',
    status: 'active',
    isSecret: false,
    group: 'payments_shipping',
    description: 'Nome técnico gravado em order_payments (ex.: encripta_gateway).',
    placeholder: 'encripta_gateway',
    defaultValue: 'encripta_gateway',
  },
  {
    key: 'PAYMENT_PROVIDER_API_URL',
    label: 'URL da API de Cobranças (Pix / Cartão)',
    required: 'Opcional',
    status: 'active',
    isSecret: false,
    group: 'payments_shipping',
    description: 'Endpoint POST para geração de Pix Copia e Cola / link seguro de cartão. Se vazio, usa fallback assistido pelo ateliê.',
    placeholder: 'https://seu-projeto.supabase.co/functions/v1/payments-create',
    defaultValue: '',
  },
  {
    key: 'PAYMENT_PROVIDER_API_KEY',
    label: 'Chave da API de Pagamentos',
    required: 'Opcional',
    status: 'active',
    isSecret: true,
    group: 'payments_shipping',
    description: 'Chave secreta enviada em X-API-Key na criação de cobranças. Se vazia, reutiliza ENCRIPTA_CATALOG_API_KEY.',
    placeholder: 'Opcional',
    defaultValue: '',
  },
  {
    key: 'PAYMENT_WEBHOOK_SIGNING_SECRET',
    label: 'Segredo HMAC do Webhook de Pagamentos',
    required: 'Opcional',
    status: 'active',
    isSecret: true,
    group: 'payments_shipping',
    description: 'Segredo para validar HMAC-SHA256 em /api/webhooks/payments. Se vazio, reutiliza ENCRIPTA_WEBHOOK_SIGNING_SECRET.',
    placeholder: 'Opcional',
    defaultValue: '',
  },
  {
    key: 'PAYMENT_WEBHOOK_AUTH_TOKEN',
    label: 'Token Adicional do Webhook de Pagamentos',
    required: 'Opcional',
    status: 'active',
    isSecret: true,
    group: 'payments_shipping',
    description: 'Token Bearer ou header customizado opcional exigido em /api/webhooks/payments.',
    placeholder: 'Opcional',
    defaultValue: '',
  },
];

export type EncriptaSettingsMap = Record<EncriptaSettingKey, string>;

export interface MaskedSettingItem extends EncriptaSettingMeta {
  value: string;
  hasValue: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

// ============================================================================
// Webhook Push (Seção 2.1)
// ============================================================================

export type EncriptaWebhookEvent =
  | 'integration.ping'
  | 'product.upserted'
  | 'product.stock_price_updated'
  | 'product.deleted'
  | 'catalog.full_sync'
  | 'category.upserted'
  | 'category.deleted';

export interface EncriptaWebhookPingData {
  message?: string;
  site_id?: string;
  site_name?: string;
  timestamp?: string;
}

export interface EncriptaWebhookProductData {
  product: EncriptaCanonicalProduct;
}

export interface EncriptaWebhookDeletedData {
  id: string;
  deleted_at?: string;
}

export interface EncriptaWebhookCategoryUpsertedData {
  category?: EncriptaCategoryItem;
}

export interface EncriptaWebhookCategoryDeletedData {
  id?: string;
  slug?: string;
  deleted_at?: string;
}

export interface EncriptaWebhookFullSyncData {
  products: EncriptaCanonicalProduct[];
  categories?: EncriptaCategoryItem[];
  active_product_ids?: string[];
  replace_all?: boolean;
  sync_id?: string;
  batch_count?: number;
  batch_index?: number;
  total_batches?: number;
}

export interface EncriptaWebhookEnvelope<TData = Record<string, unknown>> {
  event: EncriptaWebhookEvent;
  delivery_id: string;
  site_id?: string;
  organization_id?: string;
  sent_at?: string;
  data: TData;
}

export interface EncriptaWebhookResponse {
  ok: boolean;
  delivery_id: string;
  duplicate?: boolean;
  ignored_stale?: boolean;
  synced_count?: number;
  pruned_products_count?: number;
  pruned_categories_count?: number;
  external_product_id?: string;
  external_category_id?: string;
  publication_url?: string;
  error?: string;
}

// ============================================================================
// Catálogo Canônico, Mídia, Taxonomia e Grade/Variações (Seções 3 e 4.1)
// ============================================================================

export interface EncriptaCategoryRef {
  id: string;
  name: string;
  slug: string;
  image_url?: string | null;
  description?: string | null;
  is_active?: boolean;
  visible?: boolean;
  status?: string;
  deleted_at?: string | null;
}

export interface EncriptaCategoryItem {
  id: string;
  parent_id?: string | null;
  name: string;
  slug: string;
  image_url?: string | null;
  description?: string | null;
  product_count?: number;
  is_active?: boolean;
  visible?: boolean;
  status?: string;
  deleted_at?: string | null;
  updated_at?: string;
  subcategories?: EncriptaCategoryItem[];
}

export interface EncriptaAttribute {
  id: string;
  name?: string;
  value_name: string;
}

export interface EncriptaDimensions {
  weight: number | null;
  weight_unit: string;
  width: number | null;
  height: number | null;
  depth: number | null;
  dimension_unit: string;
  weight_kg?: number | null;
  width_cm?: number | null;
  height_cm?: number | null;
  depth_cm?: number | null;
}

export interface EncriptaMediaImage {
  id: string;
  url: string;
  order: number;
  is_cover: boolean;
}

export type EncriptaVideoProvider = 'youtube' | 'vimeo' | 'mp4' | 'hls';

export interface EncriptaMediaVideo {
  id: string;
  provider: EncriptaVideoProvider;
  url: string;
  embed_url?: string | null;
  thumbnail_url?: string | null;
  title?: string | null;
  order: number;
}

export interface EncriptaProductMedia {
  cover_url: string | null;
  images: EncriptaMediaImage[];
  videos: EncriptaMediaVideo[];
}

export interface EncriptaProductOption {
  id: string;
  name: string;
  values: string[];
}

export interface EncriptaProductVariant {
  variant_id: string;
  sku: string | null;
  gtin: string | null;
  title: string;
  option_values: Record<string, string>;
  price: number;
  compare_at_price: number | null;
  in_stock: boolean;
  stock_qty: number | null;
  image_url: string | null;
  dimensions?: EncriptaDimensions | null;
  is_default: boolean;
  status: string;
}

export interface EncriptaCanonicalProduct {
  id: string;
  slug: string;
  sku: string | null;
  gtin: string | null;
  type: 'product' | 'service' | string;
  name: string;
  description: string | null;
  brand: string | null;
  status: string;
  featured: boolean;
  display_order: number;
  search_keywords: string[];
  updated_at: string;

  price: number;
  compare_at_price: number | null;
  currency: string;
  in_stock: boolean;
  stock_qty: number | null;

  category: EncriptaCategoryRef | null;
  subcategory: EncriptaCategoryRef | null;
  attributes: EncriptaAttribute[];
  dimensions: EncriptaDimensions;
  media: EncriptaProductMedia;

  // Flags opcionais de visibilidade / ciclo de vida (PLANO-012)
  visible?: boolean;
  is_visible?: boolean;
  published?: boolean;
  is_active?: boolean;
  deleted_at?: string | null;

  // Bloco A — Antecipado (Reserva de Contrato)
  has_variants?: boolean;
  options?: EncriptaProductOption[];
  variants?: EncriptaProductVariant[];
}

export type CatalogSortOption = 'featured' | 'price_asc' | 'price_desc' | 'name' | 'updated_at';

export interface StoreManifestResponse {
  connected: boolean;
  source: 'encripta' | 'local';
  currency: string;
  locale: string;
  checkout_mode: EncriptaCheckoutMode;
  shipping_origin_zip: string;
}

export interface EncriptaManifestShipping {
  provider?: string | null;
  enabled?: boolean;
  environment?: string | null;
  origin_zip?: string | null;
  quote_endpoint?: string | null;
}

export interface EncriptaRemoteManifest {
  currency?: string;
  total_products?: number;
  catalog_version?: string;
  generated_at?: string;
  shipping?: EncriptaManifestShipping | null;
  dimensions_contract?: Record<string, unknown> | null;
  [key: string]: unknown;
}

export interface CatalogProductsResponse {
  source: 'encripta' | 'local';
  not_modified?: boolean;
  items: EncriptaCanonicalProduct[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

// ============================================================================
// Cupons e Promoções — Bloco B (Seção 4.2)
// ============================================================================

export type CouponRefusalReason =
  | 'not_found'
  | 'inactive'
  | 'not_started'
  | 'expired'
  | 'min_order_value'
  | 'limit_reached'
  | 'scope_mismatch';

export interface CouponValidateItem {
  product_id: string;
  variant_id?: string | null;
  category_id?: string | null;
  quantity: number;
  unit_price: number;
}

export interface CouponValidateRequest {
  code: string;
  order_value: number;
  customer_key?: string | null;
  items?: CouponValidateItem[];
}

export interface CouponValidateResponse {
  valid: boolean;
  reason: CouponRefusalReason | null;
  promotion_id: string | null;
  kind: 'coupon' | 'promo_code' | 'referral' | string | null;
  discount_type: 'percent' | 'fixed' | null;
  discount_value: number;
  discount_amount: number;
  min_order_value: number | null;
  expires_at: string | null;
}

// ============================================================================
// Pedidos Canônicos — Bloco C (Seção 4.3)
// ============================================================================

export interface EncriptaOrderItemPayload {
  product_id: string;
  external_product_id: string;
  variant_id: string | null;
  sku: string | null;
  description: string;
  quantity: number;
  unit_price: number;
  discount: number;
  total: number;
}

export interface EncriptaOrderPayload {
  id: string;
  external_order_id: string;
  source_platform: string;
  site_id: string | null;
  status: string;
  currency: string;
  created_at: string;
  customer: {
    name: string;
    cpf_cnpj: string;
    email: string;
    phone: string;
  };
  shipping_address: {
    recipient_name: string;
    zip_code: string;
    street: string;
    number: string;
    complement?: string | null;
    neighborhood: string;
    city: string;
    state: string;
    country: string;
  };
  shipping: {
    method: string;
    carrier: string;
    cost: number;
    estimated_days: number;
    tracking_code: string | null;
  };
  payment: {
    method: string;
    status: string;
    provider: string;
    provider_transaction_id: string | null;
    installments: number;
    paid_at: string | null;
  };
  coupon_code: string | null;
  subtotal: number;
  discount_total: number;
  shipping_total: number;
  total: number;
  notes?: string | null;
  items: EncriptaOrderItemPayload[];
}

export type ShippingQuoteType = 'provider' | 'estimated' | 'pickup';

export interface CanonicalShippingQuote {
  serviceId: string;
  serviceName: string;
  price: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  carrierName: string;
  isSpecializedFurniture: boolean;
  quoteType: ShippingQuoteType;
}

export interface ShippingQuoteResponse {
  ok: boolean;
  originZip: string;
  destinationZip: string;
  billableWeightKg: number;
  quoteType: ShippingQuoteType;
  quotes: CanonicalShippingQuote[];
  error?: string;
}

export type PaymentTransactionStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'expired'
  | 'refunded'
  | 'awaiting_gateway_config';

export type EncriptaOpSyncStatus =
  | 'awaiting_payment'
  | 'synced'
  | 'retry_pending'
  | 'pending'
  | 'local_only'
  | 'mock_local';

export interface CheckoutPaymentInfo {
  id: string;
  order_id: string;
  provider: string;
  external_id: string | null;
  method: 'pix' | 'credit_card';
  status: PaymentTransactionStatus;
  amount: number;
  currency: string;
  pix_payload: string | null;
  qr_code_image: string | null;
  payment_url: string | null;
  expires_at: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CheckoutPaymentResponse {
  ok: boolean;
  mode?: 'gateway' | 'assisted_fallback';
  reused?: boolean;
  payment?: CheckoutPaymentInfo;
  error?: string;
}

export interface CheckoutOrderStatusResponse {
  ok: boolean;
  order_id: string;
  status: string;
  payment_status: string;
  payment_method: string;
  installments: number;
  subtotal: number;
  discount_total: number;
  shipping_total: number;
  total: number;
  currency: string;
  shipping_quote_type?: ShippingQuoteType | null;
  encripta_op_sync_status?: EncriptaOpSyncStatus;
  paid_at?: string | null;
  updated_at: string;
  payment: CheckoutPaymentInfo | null;
  error?: string;
}

export interface CheckoutOrderSummary {
  subtotal: number;
  discount_total: number;
  shipping_total: number;
  total: number;
  currency: string;
  status: string;
  payment_status?: string;
  shipping_quote_type?: ShippingQuoteType;
}

export interface CheckoutOrderResponse {
  ok: boolean;
  id: string;
  access_token?: string;
  encripta_sync_status: EncriptaOpSyncStatus;
  encripta_order_id?: string | null;
  summary?: CheckoutOrderSummary;
  error?: string;
}

// ============================================================================
// Governança Admin / Logs (Seção 5)
// ============================================================================

export interface WebhookInboxLogEntry {
  delivery_id: string;
  event: string;
  site_id: string | null;
  http_status_returned: number;
  processed_at: string;
  error_message: string | null;
}

export interface CatalogCacheMeta {
  id: string;
  catalog_version: string | null;
  etag: string | null;
  last_pulled_at: string | null;
  manifest_json: string | null;
}

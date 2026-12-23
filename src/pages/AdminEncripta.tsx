import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  KeyRound,
  RefreshCw,
  Copy,
  Check,
  Save,
  LogOut,
  Webhook,
  Database,
  Activity,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import tamborilIcon from '@/assets/tamboril-icon.png';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  CatalogCacheMeta,
  EncriptaSettingKey,
  MaskedSettingItem,
  WebhookInboxLogEntry,
} from '@/types/encripta';

interface AuthMeState {
  authenticated: boolean;
  configured?: boolean;
  encryption_configured?: boolean;
}

interface AdminStatusResponse {
  ok: boolean;
  webhook_endpoint_url: string;
  payment_webhook_endpoint_url?: string;
  pull_configured: boolean;
  push_configured: boolean;
  orders_configured: boolean;
  payments_configured?: boolean;
  shipping_provider_configured?: boolean;
  pending_op_retries?: number;
  sync_mode: string;
  checkout_mode: string;
  active_products: number;
  archived_products?: number;
  categories_count: number;
  hidden_categories_count?: number;
  cache_meta: CatalogCacheMeta | null;
  recent_webhooks: WebhookInboxLogEntry[];
}

const GROUP_LABELS: Record<MaskedSettingItem['group'], { title: string; subtitle: string }> = {
  connection: {
    title: '1. Conexão Pull API & Identidade do Site',
    subtitle: 'Credenciais para leitura do catálogo canônico do Sistema Encripta via BFF.',
  },
  webhook: {
    title: '2. Receptor de Webhooks (Encripta → Site)',
    subtitle: 'Assinatura HMAC-SHA256 e proteção anti-replay para atualizações push em tempo real.',
  },
  orders: {
    title: '3. Envio de Pedidos (Site → Encripta)',
    subtitle: 'Destino autenticado para fechamento de pedidos no ecommerce-webhook do Encripta.',
  },
  store: {
    title: '4. Cache, Moeda e Formatação',
    subtitle: 'Parâmetros operacionais da vitrine e TTL do cache local no D1.',
  },
  anticipated: {
    title: '5. Contratos Antecipados (Reserva Padrão-Ouro)',
    subtitle: 'Cupons/promoções, CEP de expedição e modo de conversão sem necessidade de novo deploy.',
  },
  payments_shipping: {
    title: '6. Frete Externo & Recebimentos (Pix / Cartão)',
    subtitle: 'Credenciais opcionais de cotação externa e cobranças. Segredos vazios reutilizam automaticamente as chaves do Encripta.',
  },
};

export const AdminEncripta = () => {
  const [authState, setAuthState] = useState<AuthMeState | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [password, setPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);

  const [settings, setSettings] = useState<MaskedSettingItem[]>([]);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [statusData, setStatusData] = useState<AdminStatusResponse | null>(null);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [paymentWebhookUrl, setPaymentWebhookUrl] = useState('');

  const [loadingPanel, setLoadingPanel] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [resyncing, setResyncing] = useState(false);
  const [purging, setPurging] = useState(false);
  const [testingManifest, setTestingManifest] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [copiedPaymentWebhook, setCopiedPaymentWebhook] = useState(false);

  const loadPanelData = useCallback(async () => {
    setLoadingPanel(true);
    try {
      const [settingsRes, statusRes] = await Promise.all([
        fetch('/api/admin/encripta/settings', { credentials: 'include' }),
        fetch('/api/admin/encripta/status', { credentials: 'include' }),
      ]);

      if (settingsRes.ok) {
        const sJson = (await settingsRes.json()) as {
          webhook_endpoint_url: string;
          payment_webhook_endpoint_url?: string;
          settings: MaskedSettingItem[];
        };
        setSettings(sJson.settings || []);
        setWebhookUrl(sJson.webhook_endpoint_url || `${window.location.origin}/api/webhooks/encripta/catalog`);
        setPaymentWebhookUrl(
          sJson.payment_webhook_endpoint_url || `${window.location.origin}/api/webhooks/payments`,
        );
        const initial: Record<string, string> = {};
        for (const item of sJson.settings || []) {
          initial[item.key] = item.value;
        }
        setFormValues(initial);
      }

      if (statusRes.ok) {
        const stJson = (await statusRes.json()) as AdminStatusResponse;
        setStatusData(stJson);
      }
    } catch (err) {
      console.error('[AdminEncripta] Falha ao carregar painel:', err);
      toast.error('Erro ao carregar dados do painel administrativo.');
    } finally {
      setLoadingPanel(false);
    }
  }, []);

  const checkAuth = useCallback(async () => {
    setLoadingAuth(true);
    try {
      const res = await fetch('/api/admin/auth/me', { credentials: 'include' });
      if (res.ok) {
        const data = (await res.json()) as AuthMeState;
        setAuthState(data);
        if (data.authenticated) {
          await loadPanelData();
        }
      } else {
        setAuthState({ authenticated: false });
      }
    } catch {
      setAuthState({ authenticated: false });
    } finally {
      setLoadingAuth(false);
    }
  }, [loadPanelData]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ password: password.trim() }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        toast.error(json.error || 'Falha na autenticação.');
        return;
      }
      setPassword('');
      toast.success('Sessão administrativa autenticada.');
      await checkAuth();
    } catch {
      toast.error('Não foi possível conectar ao servidor de autenticação.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/auth/logout', { method: 'POST', credentials: 'include' });
    setAuthState((prev) => (prev ? { ...prev, authenticated: false } : null));
    setSettings([]);
    setStatusData(null);
    toast.success('Sessão encerrada.');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const payload: Partial<Record<EncriptaSettingKey, string>> = {};
      for (const item of settings) {
        const val = formValues[item.key] ?? '';
        // Se é segredo e ainda está com máscara intacta, não sobrescreve
        if (item.isSecret && val.includes('••••')) {
          continue;
        }
        payload[item.key] = val;
      }

      const res = await fetch('/api/admin/encripta/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ settings: payload }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        saved_keys?: string[];
        settings?: MaskedSettingItem[];
      };

      if (!res.ok || !json.ok) {
        toast.error(json.error || 'Erro ao salvar configurações.');
        return;
      }

      toast.success(`${json.saved_keys?.length || 0} configuração(ões) salva(s) com segurança no D1.`);
      await loadPanelData();
    } catch {
      toast.error('Erro de comunicação ao salvar configurações.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleClearSecret = (key: EncriptaSettingKey) => {
    setFormValues((prev) => ({ ...prev, [key]: '' }));
    toast.info(`Campo ${key} limpo no rascunho. Clique em "Salvar Configurações" para confirmar.`);
  };

  const handleResync = async (purgeBeforeSync = false) => {
    if (purgeBeforeSync) {
      setPurging(true);
    } else {
      setResyncing(true);
    }
    try {
      const res = await fetch('/api/admin/encripta/resync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ purge_before_sync: purgeBeforeSync }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        catalog_error?: string | null;
        applied_products?: number;
        pruned_products?: number;
        pruned_categories?: number;
        active_products_total?: number;
        categories_total?: number;
      };

      if (!res.ok || !json.ok) {
        toast.error(json.error || json.catalog_error || 'Falha ao ressincronizar catálogo.');
      } else {
        const prefix = purgeBeforeSync ? 'Cache limpo e reimportado' : 'Ressincronização concluída';
        toast.success(
          `${prefix}: ${json.applied_products ?? 0} aplicado(s), ${json.pruned_products ?? 0} produto(s) ocultado(s), ${json.pruned_categories ?? 0} categoria(s) ocultada(s), ${json.active_products_total ?? 0} ativo(s).`,
        );
      }
      await loadPanelData();
    } catch {
      toast.error('Erro de rede durante a ressincronização.');
    } finally {
      setResyncing(false);
      setPurging(false);
    }
  };

  const handleTestManifest = async () => {
    setTestingManifest(true);
    try {
      const res = await fetch('/api/catalog/manifest');
      const data = await res.json();
      if (res.ok) {
        toast.success(
          `Vitrine pública ativa (${data.connected ? 'Conectada' : 'Modo local'} | Conversão: ${data.checkout_mode} | Moeda: ${data.currency}).`,
        );
      } else {
        toast.error('Falha ao consultar /api/catalog/manifest.');
      }
    } catch {
      toast.error('API da loja indisponível no momento.');
    } finally {
      setTestingManifest(false);
    }
  };

  const handleCopyWebhookUrl = () => {
    if (!webhookUrl) return;
    navigator.clipboard.writeText(webhookUrl);
    setCopiedWebhook(true);
    toast.success('URL do webhook copiada!');
    setTimeout(() => setCopiedWebhook(false), 2500);
  };

  const handleCopyPaymentWebhookUrl = () => {
    if (!paymentWebhookUrl) return;
    navigator.clipboard.writeText(paymentWebhookUrl);
    setCopiedPaymentWebhook(true);
    toast.success('URL do webhook de pagamentos copiada!');
    setTimeout(() => setCopiedPaymentWebhook(false), 2500);
  };

  const groupedSettings = (
    ['connection', 'webhook', 'orders', 'store', 'anticipated', 'payments_shipping'] as const
  ).map((group) => ({
    group,
    ...GROUP_LABELS[group],
    items: settings.filter((s) => s.group === group),
  }));

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Admin Topbar */}
      <header className="border-b border-border/80 bg-tamboril-obsidian sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full border border-tamboril-gold/50 bg-[#252525] overflow-hidden flex items-center justify-center">
              <img src={tamborilIcon} alt="TamborilArt" className="w-full h-full object-cover" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif font-bold text-lg text-foreground">
                  Tamboril<span className="text-tamboril-gold">Art</span>
                </span>
                <Badge className="bg-tamboril-gold/15 text-tamboril-gold border border-tamboril-gold/40 text-[10px] font-mono">
                  ADMIN ENCRIPTA
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Governança de Integração Padrão-Ouro (D1 + Pages Functions)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" asChild className="border-border/80 text-xs">
              <Link to="/">
                <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
                Voltar à Loja
              </Link>
            </Button>
            {authState?.authenticated && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="border-border/80 hover:border-destructive hover:text-destructive text-xs"
              >
                <LogOut className="h-3.5 w-3.5 mr-1.5" />
                Sair
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {loadingAuth ? (
          <div className="max-w-md mx-auto mt-16 p-8 rounded-2xl bg-card border border-border/80 text-center text-sm text-muted-foreground">
            Verificando sessão administrativa...
          </div>
        ) : !authState?.authenticated ? (
          <div className="max-w-md mx-auto mt-10 p-8 rounded-2xl bg-card border border-border/80 shadow-manifesto-gold space-y-6">
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-tamboril-gold/15 text-tamboril-gold flex items-center justify-center">
                <Shield className="h-6 w-6" />
              </div>
              <h1 className="text-2xl font-serif font-bold text-foreground">
                Painel de Integração Encripta
              </h1>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Acesso restrito para gerenciamento de chaves, webhooks HMAC e ressincronização de catálogo.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">
                  Senha Administrativa
                </label>
                <div className="relative">
                  <KeyRound className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Digite a senha administrativa"
                    autoComplete="current-password"
                    className="pl-9 pr-10 bg-background border-border/80 focus:border-tamboril-gold text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    title={showLoginPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={loggingIn}
                className="w-full bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-bold"
              >
                {loggingIn ? 'Autenticando...' : 'Entrar no Painel'}
              </Button>
            </form>
          </div>
        ) : (
          <div className="space-y-10">
            {/* Status Cards & Actions */}
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-card border border-border/80 space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Produtos Ativos no D1</span>
                  <Database className="h-4 w-4 text-tamboril-gold" />
                </div>
                <div className="text-3xl font-mono font-bold text-foreground">
                  {statusData?.active_products ?? 0}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {statusData?.categories_count ?? 0} categoria(s) visível(eis)
                  {(statusData?.archived_products ?? 0) > 0 && ` • ${statusData?.archived_products} oculto(s)`}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-card border border-border/80 space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Pull API & Push HMAC</span>
                  <Activity className="h-4 w-4 text-tamboril-gold" />
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <Badge variant="outline" className={statusData?.pull_configured ? 'border-emerald-700 text-emerald-400' : 'border-border text-muted-foreground'}>
                    Pull: {statusData?.pull_configured ? 'Ativo' : 'Pendente'}
                  </Badge>
                  <Badge variant="outline" className={statusData?.push_configured ? 'border-emerald-700 text-emerald-400' : 'border-border text-muted-foreground'}>
                    Push HMAC: {statusData?.push_configured ? 'Ativo' : 'Pendente'}
                  </Badge>
                  <Badge variant="outline" className={statusData?.orders_configured ? 'border-emerald-700 text-emerald-400' : 'border-border text-muted-foreground'}>
                    Pedidos: {statusData?.orders_configured ? 'Ativo' : 'Local'}
                  </Badge>
                  <Badge variant="outline" className={statusData?.payments_configured ? 'border-emerald-700 text-emerald-400' : 'border-border text-muted-foreground'}>
                    Pagamentos: {statusData?.payments_configured ? 'Gateway' : 'Assistido'}
                  </Badge>
                  <Badge variant="outline" className={statusData?.shipping_provider_configured ? 'border-emerald-700 text-emerald-400' : 'border-border text-muted-foreground'}>
                    Frete: {statusData?.shipping_provider_configured ? 'API' : 'Estimado'}
                  </Badge>
                  {(statusData?.pending_op_retries ?? 0) > 0 && (
                    <Badge variant="outline" className="border-amber-600 text-amber-300 font-mono">
                      OP Retry: {statusData?.pending_op_retries}
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground font-mono">
                  Sync: {statusData?.sync_mode || 'hybrid'} • Conv: {statusData?.checkout_mode || 'native_checkout'}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-card border border-border/80 space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Cache & ETag</span>
                  <CheckCircle2 className="h-4 w-4 text-tamboril-gold" />
                </div>
                <div className="text-xs font-mono text-foreground truncate">
                  ETag: {statusData?.cache_meta?.etag || '—'}
                </div>
                <p className="text-[11px] text-muted-foreground font-mono truncate">
                  Versão: {statusData?.cache_meta?.catalog_version || '—'}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  Último pull:{' '}
                  {statusData?.cache_meta?.last_pulled_at
                    ? new Date(statusData.cache_meta.last_pulled_at).toLocaleString('pt-BR')
                    : 'Nunca'}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-card border border-border/80 flex flex-col justify-between gap-2">
                <Button
                  type="button"
                  onClick={() => handleResync(false)}
                  disabled={resyncing || purging || loadingPanel}
                  className="w-full bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-bold text-xs"
                >
                  <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${resyncing ? 'animate-spin' : ''}`} />
                  {resyncing ? 'Ressincronizando...' : 'Ressincronizar Catálogo Agora'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleResync(true)}
                  disabled={resyncing || purging || loadingPanel}
                  className="w-full border-amber-700/60 text-amber-300 hover:border-amber-500 hover:bg-amber-950/40 text-xs"
                >
                  <Trash2 className={`h-3.5 w-3.5 mr-1.5 ${purging ? 'animate-pulse' : ''}`} />
                  {purging ? 'Limpando e Reimportando...' : 'Limpar Cache Local & Reimportar'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleTestManifest}
                  disabled={testingManifest}
                  className="w-full border-border/80 hover:border-tamboril-gold text-xs"
                >
                  Testar Conexão (/v1/manifest)
                </Button>
              </div>
            </section>

            {/* Webhook Receiver Endpoint Box */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-tamboril-obsidian border border-tamboril-gold/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-tamboril-gold uppercase tracking-wider">
                    <Webhook className="h-4 w-4" />
                    Webhook de Catálogo (Encripta → Site)
                  </div>
                  <p className="text-xs font-mono text-tamboril-cream break-all">{webhookUrl}</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyWebhookUrl}
                  className="shrink-0 border-tamboril-gold/50 text-tamboril-gold hover:bg-tamboril-gold hover:text-tamboril-obsidian text-xs"
                >
                  {copiedWebhook ? <Check className="h-3.5 w-3.5 mr-1.5" /> : <Copy className="h-3.5 w-3.5 mr-1.5" />}
                  {copiedWebhook ? 'Copiado!' : 'Copiar URL'}
                </Button>
              </div>

              <div className="p-5 rounded-2xl bg-tamboril-obsidian border border-tamboril-gold/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-tamboril-gold uppercase tracking-wider">
                    <Webhook className="h-4 w-4" />
                    Webhook de Pagamentos (Gateway → Site)
                  </div>
                  <p className="text-xs font-mono text-tamboril-cream break-all">
                    {paymentWebhookUrl || statusData?.payment_webhook_endpoint_url || `${window.location.origin}/api/webhooks/payments`}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyPaymentWebhookUrl}
                  className="shrink-0 border-tamboril-gold/50 text-tamboril-gold hover:bg-tamboril-gold hover:text-tamboril-obsidian text-xs"
                >
                  {copiedPaymentWebhook ? <Check className="h-3.5 w-3.5 mr-1.5" /> : <Copy className="h-3.5 w-3.5 mr-1.5" />}
                  {copiedPaymentWebhook ? 'Copiado!' : 'Copiar URL'}
                </Button>
              </div>
            </section>

            {/* Settings Form */}
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-serif font-bold text-foreground">
                    Variáveis de Configuração no D1 ({settings.length} Chaves)
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Chaves secretas são cifradas em AES-256-GCM no banco D1 e nunca são enviadas ao JavaScript da loja.
                  </p>
                </div>

                <Button
                  type="submit"
                  disabled={savingSettings}
                  className="bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-bold px-6 shrink-0"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {savingSettings ? 'Salvando...' : 'Salvar Configurações'}
                </Button>
              </div>

              <div className="space-y-6">
                {groupedSettings.map((section) => (
                  <div key={section.group} className="p-6 rounded-2xl bg-card border border-border/80 space-y-5">
                    <div className="border-b border-border/60 pb-3">
                      <h3 className="font-serif font-bold text-lg text-foreground">{section.title}</h3>
                      <p className="text-xs text-muted-foreground font-light">{section.subtitle}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {section.items.map((item) => {
                        const val = formValues[item.key] ?? '';
                        const isRevealed = Boolean(revealedKeys[item.key]);

                        return (
                          <div key={item.key} className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <label className="text-xs font-semibold text-foreground">
                                {item.label}{' '}
                                <span className="font-mono text-[10px] text-muted-foreground">({item.key})</span>
                              </label>
                              <div className="flex items-center gap-1.5">
                                <Badge
                                  variant="outline"
                                  className={
                                    item.status === 'active'
                                      ? 'text-[10px] border-emerald-700/70 text-emerald-400'
                                      : 'text-[10px] border-tamboril-gold/50 text-tamboril-gold'
                                  }
                                >
                                  {item.status === 'active' ? 'Ativo hoje' : 'Antecipado'}
                                </Badge>
                                <Badge variant="outline" className="text-[10px] border-border/80 text-muted-foreground">
                                  {item.required}
                                </Badge>
                              </div>
                            </div>

                            {item.key === 'ENCRIPTA_SYNC_MODE' ? (
                              <select
                                value={val || 'hybrid'}
                                onChange={(e) => setFormValues((p) => ({ ...p, [item.key]: e.target.value }))}
                                className="w-full h-10 px-3 rounded-md border border-border/80 bg-background text-xs text-foreground focus:outline-none focus:border-tamboril-gold"
                              >
                                <option value="hybrid">hybrid (Push + Pull TTL/ETag — Recomendado)</option>
                                <option value="pull">pull (Consulta Pull API via If-None-Match)</option>
                                <option value="push">push (Somente Webhooks Push no D1)</option>
                              </select>
                            ) : item.key === 'ENCRIPTA_CHECKOUT_MODE' ? (
                              <select
                                value={val || 'native_checkout'}
                                onChange={(e) => setFormValues((p) => ({ ...p, [item.key]: e.target.value }))}
                                className="w-full h-10 px-3 rounded-md border border-border/80 bg-background text-xs text-foreground focus:outline-none focus:border-tamboril-gold"
                              >
                                <option value="native_checkout">native_checkout (Sacola + Checkout Completo)</option>
                                <option value="whatsapp_quote">whatsapp_quote (Orçamento Direto via WhatsApp)</option>
                                <option value="catalog_only">catalog_only (Vitrine Institucional / Exposição)</option>
                              </select>
                            ) : (
                              <div className="flex gap-2">
                                <div className="relative flex-1">
                                  <Input
                                    type={item.isSecret && !isRevealed && !val.includes('••••') ? 'password' : 'text'}
                                    value={val}
                                    placeholder={item.placeholder}
                                    onChange={(e) =>
                                      setFormValues((p) => ({ ...p, [item.key]: e.target.value }))
                                    }
                                    className="text-xs font-mono bg-background border-border/80 focus:border-tamboril-gold pr-9"
                                  />
                                  {item.isSecret && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRevealedKeys((p) => ({ ...p, [item.key]: !p[item.key] }))
                                      }
                                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                      title="Mostrar/ocultar entrada"
                                    >
                                      {isRevealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                                    </button>
                                  )}
                                </div>
                                {item.isSecret && item.hasValue && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleClearSecret(item.key)}
                                    className="text-[11px] border-border/80 shrink-0"
                                  >
                                    Limpar
                                  </Button>
                                )}
                              </div>
                            )}

                            <p className="text-[11px] text-muted-foreground font-light leading-snug">
                              {item.description}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </form>

            {/* Webhook Inbox Log Audit Table */}
            <section className="p-6 rounded-2xl bg-card border border-border/80 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-lg text-foreground">
                    Auditoria de Webhooks Recebidos (<code className="text-sm font-mono">webhook_inbox_log</code>)
                  </h3>
                  <p className="text-xs text-muted-foreground font-light">
                    Registro idempotente das últimas 50 entregas recebidas do Sistema Encripta.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={loadPanelData}
                  disabled={loadingPanel}
                  className="text-xs border-border/80"
                >
                  <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loadingPanel ? 'animate-spin' : ''}`} />
                  Atualizar Logs
                </Button>
              </div>

              {!statusData?.recent_webhooks || statusData.recent_webhooks.length === 0 ? (
                <div className="py-10 text-center text-xs text-muted-foreground border border-dashed border-border/60 rounded-xl">
                  Nenhum evento de webhook recebido até o momento.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-border/60 text-muted-foreground font-mono">
                        <th className="py-2 pr-4">Delivery ID</th>
                        <th className="py-2 pr-4">Evento</th>
                        <th className="py-2 pr-4">Status HTTP</th>
                        <th className="py-2 pr-4">Processado em</th>
                        <th className="py-2">Mensagem</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {statusData.recent_webhooks.map((row) => (
                        <tr key={row.delivery_id} className="hover:bg-background/40">
                          <td className="py-2.5 pr-4 font-mono text-[11px]">{row.delivery_id}</td>
                          <td className="py-2.5 pr-4 font-mono text-tamboril-gold">{row.event}</td>
                          <td className="py-2.5 pr-4">
                            <Badge
                              variant="outline"
                              className={
                                row.http_status_returned >= 200 && row.http_status_returned < 300
                                  ? 'border-emerald-700 text-emerald-400 font-mono'
                                  : 'border-destructive text-destructive font-mono'
                              }
                            >
                              {row.http_status_returned}
                            </Badge>
                          </td>
                          <td className="py-2.5 pr-4 text-muted-foreground font-mono">
                            {new Date(row.processed_at).toLocaleString('pt-BR')}
                          </td>
                          <td className="py-2.5 text-muted-foreground">{row.error_message || 'OK'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminEncripta;

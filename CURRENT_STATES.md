# CURRENT_STATES.md - Hot Storage (Foco Operacional)

## Metadados do Projeto
- **Projeto**: Loja Virtual Oficial TamborilArt (`tamboril-verde-weave`)
- **Objetivo Central**: Manter a base comercial da loja virtual TamborilArt (identidade escura chiaroscuro, dourado e tipografia serifada clássica com forte apelo de e-commerce e vitrine), a partir do estado restaurado `7e6738b` + emblema oficial (`PLANO-009`), implementando a arquitetura padrão-ouro de integração com o Sistema Encripta (`PLANO-010` — Cloudflare Pages Functions + D1).
- **Última Atualização**: 2026-12-22

---

## Governança de MCPs por Demanda Eminente
- **MCPs Necessários na Fase Local Atual**: Nenhum servidor MCP externo (operações locais via Node, Vite, Vitest e Wrangler D1 local).
- **MCP Utilizado no Deploy Remoto**: `cloudflare_cloudflare` (provisionamento do D1 remoto `tamboril-store-db`, migrations `0001`–`0004`, binding no Pages e verificação de deploy — pode ser desativado ao retornar à fase exclusivamente local).
- **MCPs Dispensados / Inativos**:
  - `meta-social-technologies`, `google-cloud-developer_developer-knowledge`, `gemini-api_gemini-api-docs`.
- **MCPs de Apoio Sob Demanda**:
  - `chrome-devtools`: Inspeção visual responsiva local (`localhost`) quando solicitada pelo operador.

---

## Skills Locais do Projeto (.agents/skills/)
1. `arch-guard`: Diretrizes inegociáveis de posicionamento comercial, conversão, segurança e proibição de rotas conceituais inúteis.
2. `ui-patterns`: Padrões shadcn/ui, Tailwind CSS, responsividade mobile e tokens visuais HSL da TamborilArt.
3. `catalog-curation`: Curadoria e modelagem de produtos (categorias oficiais e dinâmicas, especificações de madeira maciça, certificação e peças únicas).
4. `ecommerce-flow`: Regras de carrinho persistente com variações, cupons de desconto, cálculo de frete especializado por peso/cubagem, checkout assistido/direto e gestão de pedidos.
5. `encripta-integration`: Contratos canônicos padrão-ouro (`PLANO-202`), arquitetura BFF Cloudflare Pages Functions (`/api/catalog/*`, `/api/checkout/*`, `/api/admin/*`), webhook receptor HMAC-SHA256 (`/api/webhooks/encripta/catalog`) e persistência em 5 tabelas no D1.
6. `qa-testing`: Procedimentos locais de qualidade, testes Vitest, verificação de tipagem TypeScript (`app` e `functions`), linter e validação de build de produção (`npm run build`).

---

## Status Operacional Atual
- **Planos Concluídos e Publicados em Produção**: `ID: PLANO-010`, `PLANO-011`, `PLANO-012`, `PLANO-013` e `PLANO-014` arquivados em [ARCHIVE_GLOBAL.md](file:///home/vinicius/HDFedora/Projetos/tamboril-verde-weave/ARCHIVE_GLOBAL.md).
- **Estado**: Produção provisionada no Cloudflare Pages (`tamborilart`) com banco D1 remoto `tamboril-store-db` (`database_id: 427e9087-cd4c-4188-8c20-29144c78954a`) e migrations `0001`–`0004` aplicadas. Pendente apenas o cadastro manual dos secrets `SITE_ADMIN_PASSWORD` e `SITE_ENCRYPTION_KEY` no painel Cloudflare e credenciais Encripta em `/admin`.
- **URL Oficial em Produção**: https://tamborilart.pages.dev
- **Referência Visual/Comercial para Futuras Edições**: [1.html](file:///home/vinicius/Área%20de%20trabalho/1.html)
- **Histórico Macro Anterior**: [ARCHIVE_GLOBAL.md](file:///home/vinicius/HDFedora/Projetos/tamboril-verde-weave/ARCHIVE_GLOBAL.md) (`ID: PLANO-001` a `PLANO-006`, `PLANO-008` a `PLANO-014`).

---

## Fases do Plano de Ação em Andamento

- Nenhum plano ativo em execução no momento. Aguardando definição do próximo ciclo pelo operador.

---

## Registro de Auto-Aprimoramento (Self-Annealing)
- **Stacking Context (`backdrop-blur-md` no `<header>`) vs `CartSheet` e `CategoriesMegaMenu`**: Aplicar `bg-tamboril-obsidian/95 backdrop-blur-md` no `<header>` fixo (`z-50`) criou contexto de empilhamento que deixava o texto do Hero vazar sob o MegaMenu e cobria o topo do `CartSheet` (`z-50`). Manter o `<header>` sólido (`bg-tamboril-obsidian`), usar `z-50` no `CategoriesMegaMenu`, `z-[60]` no `CartSheet` e guarda de `350ms` (`hoverOpenedAtRef`) no clique de `Categorias` elimina o vazamento, a oclusão e o fechamento acidental em hover+click.
- **Compatibilidade `npm ci` no Cloudflare Pages (`.npmrc`)**: No `npm@10.9.9` usado pelo Cloudflare Pages, o `peerOptional vitest@"^4.1.0 || ^5.0.0"` declarado por `@cloudflare/workers-utils@0.64.0` conflita com `vitest@3.2.7` (`vite@^5.4.19`) e falha com `EUSAGE: Missing: vitest@5.1.2 from lock file`. Adicionar `.npmrc` com `legacy-peer-deps=true` faz `npm clean-install` e `npm ci` ignorarem a resolução de peerDependencies opcionais conflitantes com saída `0` e sem avisos `ERESOLVE`.
- **Lockfile Obsoleto no Cloudflare Pages + `wrangler.jsonc`**: Quando `wrangler.jsonc` está presente na raiz, o build v2 do Cloudflare Pages entra no modo Wrangler e ignora `SKIP_DEPENDENCY_INSTALL` do dashboard; manter `bun.lockb` desatualizado junto ao `package-lock.json` fazia o build falhar com `bun install --frozen-lockfile`. A remoção de `bun.lockb` corrige o deploy permanentemente.
- **Checkout Autoritativo no BFF (Zero Trust no F12)**: Nunca aceitar `unitPrice`, `discount`, `total` ou `status: "paid"` do navegador; sempre consultar `catalog_products` no D1, revalidar cupom server-side, forçar `status: "pending"` / `payment.status: "pending"` e devolver apenas `summary` sanitizado (sem `canonical_payload`/`site_id`/`err.message` bruto).
- **Rate-Limit de Login Admin sem PII de IP**: Armazenar apenas `SHA-256(ip + pepper)` em `admin_login_attempts` (5 falhas → bloqueio de 15 min / `HTTP 429` com `Retry-After`).
- **CSP + Whitelist de Iframes em Cloudflare Pages**: `public/_headers` + validação estrita de hosts HTTPS (`youtube.com`, `youtube-nocookie.com`, `player.vimeo.com`) com `sandbox` bloqueiam embeds arbitrários e indexação de `/admin` e `/api/`.
- **Reconciliação *Mark-and-Sweep* na Pull API & `catalog.full_sync`**: `upsert` isolado nunca remove registros omitidos pelo ERP; executar *mark-and-sweep* paginado em lotes de 50 IDs (limite de bind params do Cloudflare D1) após todas as páginas HTTP `200` ou fechamento dos lotes de `full_sync` elimina produtos/categorias órfãos mesmo quando `data: []`.
- **Anti-Ressurreição Temporal em `softDeleteProduct`**: Atualizar `source_updated_at = deletedAt` ao arquivar impede que entregas `product.upserted` atrasadas reativem produtos já removidos/ocultados.
- **Invalidação de ETag na Migration `0003`**: Zerar `etag` e `last_pulled_at` em `catalog_cache_meta` (sem tocar em `site_integration_settings`) força 1 ciclo imediato de reconciliação no próximo acesso/resync.
- **Guarda `source === 'encripta'` em Listas Vazias**: Remover `&& remote.categories.length > 0` e tratar `HTTP 404` JSON em `getProductBySlug` impede que o frontend ressuscite as 12 categorias mockadas (`CATEGORIES`) ou `PRODUCTS_DATA` quando o catálogo integrado está legitimamente vazio.
- **Contrato Real da Pull API Encripta (`data`)**: A resposta real do Encripta em `/v1/catalog` e `/v1/categories` encapsula o array na chave `data`; `encriptaPull.ts` passou a aceitar `data || items || products` (e `data || categories || items`), além de derivar `product_count` e `image_url` diretamente dos produtos ativos no D1 quando omitidos.
- **Higiene Visual Sem Placeholders Enganosos**: Substituir `media` vazia por `/og-logo.jpg` ou categorias sem capa por foto hardcoded de móveis do Unsplash distorce a vitrine; usar `ProductImageFallback` neutro e card editorial tipográfico mantém fidelidade de catálogo.
- **Rollback do `PLANO-007` (Direção Visual e Apelo Comercial)**: A versão do `PLANO-007` (tema claro) perdeu o apelo comercial e assumiu aparência de blog informativo. Futuras edições partem de `7e6738b` preservando o esquema escuro + dourado + `Playfair Display` e o padrão de loja/vitrine de [1.html](file:///home/vinicius/Área%20de%20trabalho/1.html).
- **Recorte Seguro do Emblema Oficial**: Em `src/assets/logo.jpg` (`1600×1336`), o emblema dourado ocupa `x=[558..1030], y=[327..731]` e o texto `TAMBORIL` inicia em `y=802`. Recortar estritamente `y<=739` e centralizar em canvas quadrado preenchido com a cor de fundo da marca evita vazamento de letras no favicon e evita corte de galhos no recorte circular (`rounded-full`) do Header/Footer.
- **Compatibilidade `vitest` com `vite@^5`**: `vitest@5.x` exige `vite>=6.4`; fixar `vitest@^3` (`3.2.7`) resolve a árvore de dependências sem conflitos com `vite@5.4.19`.
- **D1 Determinístico em Testes via `node:sqlite`**: Node 22 fornece `DatabaseSync` nativo com suporte a parâmetros posicionais `?1, ?2...` compatíveis com Cloudflare D1, permitindo executar `migrations/0001_encripta_integration.sql` real em memória no Vitest.
- **Comparação em Tempo Constante Portável**: Implementação em `functions/_lib/crypto.ts` usando apenas `Web Crypto` + XOR de bytes `Uint8Array` evita dependência de `node:crypto`, garantindo execução idêntica no Worker Cloudflare e no Vitest.
- **Correção Completa dos 14 Erros Pré-existentes de TypeScript**: `npx tsc -p tsconfig.app.json --noEmit` e `npx tsc -p tsconfig.functions.json --noEmit` agora passam ambos com 0 erros após alinhar `Checkout.tsx`, `OrderConfirmation.tsx`, `orderService.ts` e `order.ts`.
- **Conflito de Lockfiles no Cloudflare Pages Build v2 (`bun.lockb` vs `package-lock.json`)**: Resolvido no `PLANO-006` com `SKIP_DEPENDENCY_INSTALL=true` e `build_command: "npm ci && npm run build"`.

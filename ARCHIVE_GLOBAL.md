# ARCHIVE_GLOBAL.md - Cold Storage (Memória Macro)

## Histórico de Planos de Ação Integralmente Concluídos

---

### ID: PLANO-001 — Transformação da Loja Virtual Oficial TamborilArt & Preparação para o Sistema Encripta
- **Status do Plano**: Integralmente Concluído e Homologado pelo Operador (OK).
- **Data de Início**: 2026-10-19
- **Data de Homologação Final**: 2026-10-19
- **Documento do Plano**: [plano-001-tamborilart-ecommerce.md](file:///home/vinicius/.gemini/antigravity/brain/15e67c5a-cfcf-43b8-afbd-9aa0a12c7ef3/plano-001-tamborilart-ecommerce.md)
- **Objetivo Macro**: Converter o projeto experimental/utópico em e-commerce autêntico de alta marcenaria brasileira em madeira maciça, unindo posicionamento comercial agressivo, foco em faturamento e geração de valor de mercado à preservação intransigente da identidade da marca, da procedência ecológica das raízes do Cerrado (Iporá-GO) e do Manifesto do Fundador (*"Uma Jornada de Superação e Propósito"*), com arquitetura desacoplada e contratos de dados preparados para futura integração com o Sistema Encripta.

#### Resumo das Fases Executadas e Homologadas:

1. **Fase 1: Preparação do Ambiente e Higienização de Excessos (Pruning)**
   - Resolução determinística de dependências locais (`npm install` limpo).
   - Ajuste de metadados em `index.html` (`lang="pt-BR"`, título oficial e meta tags comerciais).
   - Remoção de 6 rotas fragmentadas conceituais (`/know-mission`, `/discover-cerrado`, `/mission`, `/vision`, `/values`, `/purpose`, `/verde-feedback`) com redirects elegantes para `/sobre`.
   - Criação da página oficial do Manifesto e Ateliê (`src/pages/About.tsx`), integrando a foto oficial em chiaroscuro e o texto do fundador.
   - Design tokens de luxo criados: `tamboril-obsidian` e `tamboril-graphite`.

2. **Fase 2: Modelagem de Dados, Tipos e Camada de Serviços (API-Ready Encripta)**
   - Contratos estritos em TypeScript: `src/types/product.ts`, `src/types/cart.ts`, `src/types/order.ts`.
   - Curadoria e base de dados com as 6 categorias oficiais da TamborilArt (Aparadores, Mesas, Luminárias, Abajures, Estantes, Esculturas) em `src/data/products.ts`.
   - Camada de serviços desacoplada: `productService.ts`, `shippingService.ts`, `orderService.ts`, preparada para chaveamento via `.env` (`VITE_ENCRIPTA_API_URL`).

3. **Fase 3: Reformulação do Storefront Principal**
   - Header comercial com navegação direta e sacola de compras reativa (`src/components/Header.tsx`).
   - Hero de alta conversão (`src/components/Hero.tsx`) com posicionamento de luxo e CTAs diretos.
   - Vitrines da Home: `CategoryGrid.tsx`, `FeaturedProducts.tsx`, `FounderManifesto.tsx` (bloco chiaroscuro), `BrandValues.tsx`.
   - Rodapé oficial (`src/components/Footer.tsx`) com categorias oficiais e canais em Iporá-GO.

4. **Fase 4: Catálogo Interativo e Página de Detalhe da Peça (PDP)**
   - Catálogo filtrável por Categoria, Tipo de Madeira, Exclusividade de Peça Única, Busca e Ordenação (`src/pages/Catalog.tsx`).
   - Card de produto reutilizável (`src/components/catalog/ProductCard.tsx`).
   - Página de Detalhe da Obra (`src/pages/ProductDetail.tsx`) com galeria de alta resolução, simulador de frete de carga pesada rodoviária em tempo real, ficha técnica e selo de propósito do artesão.

5. **Fase 5: Carrinho de Compras e Fluxo de Checkout Híbrido**
   - Contexto e Hook global de carrinho (`src/context/CartContext.tsx` e `src/hooks/useCart.ts`) com persistência no `localStorage` e trava estrita para peças únicas (`isUnique === true` limitado a 1).
   - Drawer lateral reativo (`src/components/cart/CartSheet.tsx`) acessível globalmente.
   - Checkout completo (`src/pages/Checkout.tsx`) com opção recomendada de "Fechamento Assistido por Concierge VIP (WhatsApp)", PIX à vista com desconto e Cartão em até 10x sem juros.
   - Página de Confirmação de Pedido (`src/pages/OrderConfirmation.tsx`) com número oficial do pedido e instruções de acompanhamento.

6. **Fase 6: Auditoria Final de Qualidade, Build Local e Homologação**
   - Checagem estática TypeScript (`npx tsc --noEmit`): 0 erros.
   - Verificação de linters (`npm run lint`): 0 erros.
   - Build de produção (`npm run build`): bundle gerado com sucesso em 5.12s.
   - Segurança de dados: `.env*` e `.tmp/` devidamente isolados no `.gitignore`.

---

### ID: PLANO-002 — Unificação Estética Chiaroscuro & Harmonização da Paleta do Manifesto em Todo o Site
- **Status do Plano**: Integralmente Concluído e Homologado (OK).
- **Data de Início**: 2026-10-19
- **Data de Homologação Final**: 2026-10-19
- **Documento do Plano**: [plano-002-paleta-manifesto-chiaroscuro.md](file:///home/vinicius/.gemini/antigravity/brain/15e67c5a-cfcf-43b8-afbd-9aa0a12c7ef3/plano-002-paleta-manifesto-chiaroscuro.md)
- **Objetivo Macro**: Eliminar todos os fundos claros residuais e unificar 100% da loja virtual sob a paleta chiaroscuro de luxo extraída do manifesto do fundador (Preto Obsidiana `#0d0d0d`, Grafite Nobre `#141414`, Ouro Ateliê `#c59b56` e sombras com halo âmbar `shadow-manifesto-gold`), garantindo contraste de alta marcenaria e sofisticação em todos os componentes.

#### Resumo das Fases Executadas:
1. **Fase 1: Redefinição dos Tokens Globais no CSS & Tailwind**: `:root` e `.dark` padronizados com Chiaroscuro escuro por padrão, sombras `manifesto-gold` e classes `card-manifesto`.
2. **Fase 2: Harmonização do Storefront Principal**: `Header.tsx`, `Hero.tsx`, `hero-button.tsx`, `CategoryGrid.tsx`, `FeaturedProducts.tsx`, `BrandValues.tsx`, `Footer.tsx`.
3. **Fase 3: Harmonização do Catálogo e PDP**: `ProductCard.tsx`, `Catalog.tsx`, `ProductDetail.tsx` com fichas técnicas e molduras escuras.
4. **Fase 4: Harmonização da Sacola, Checkout e Confirmação**: `CartSheet.tsx`, `Checkout.tsx`, `OrderConfirmation.tsx`, `NotFound.tsx`.
5. **Fase 5: QA e Build de Produção**: `npx tsc --noEmit` (0 erros), `npm run lint` (0 erros) e `npm run build` (sucesso em 5.27s).

---

### ID: PLANO-003 — Mega Menu Deslizante de Categorias & Matriz de Portfólio de Pequeno e Médio Porte
- **Status do Plano**: Integralmente Concluído e Homologado (OK).
- **Data de Início**: 2026-10-19
- **Data de Homologação Final**: 2026-10-29
- **Documento do Plano**: [plano-003-mega-menu-categorias-portfolio.md](file:///home/vinicius/.gemini/antigravity/brain/15e67c5a-cfcf-43b8-afbd-9aa0a12c7ef3/plano-003-mega-menu-categorias-portfolio.md)
- **Objetivo Macro**: Expandir a arquitetura de produtos da TamborilArt para 12 categorias oficiais de pequeno e médio porte (0,4kg a 18kg), implementando um mega menu deslizante premium no cabeçalho organizado em 4 blocos conceituais e sincronizando o catálogo, vitrines e filtros.

#### Resumo das Fases Executadas:
1. **Fase 1: Atualização dos Tipos e Estrutura de Categorias**: Union type `ProductCategory` em `src/types/product.ts`, `CATEGORIES` e dados em `src/data/products.ts` e `src/data/categories.ts`.
2. **Fase 2: Mega Menu Deslizante**: Cortina deslizante chiaroscuro no desktop com 4 blocos e accordion mobile no drawer lateral (`Header.tsx`, `CategoriesMegaMenu.tsx`).
3. **Fase 3: Harmonização do Catálogo, Filtros e Vitrine**: Filtros em `Catalog.tsx`, `CategoryGrid.tsx` e `Footer.tsx` atualizados com as 12 categorias.
4. **Fase 4: QA e Build**: `tsc --noEmit` (0 erros), `lint` (0 erros) e `build` com sucesso. Fundo calibrado para Preto Obsidiana sólido contra vazamentos ópticos.

---

### ID: PLANO-004 — Redesign Editorial & Galeria de Arte Autoral (Inspiração Firma Casa & Raízes do Cerrado)
- **Status do Plano**: Integralmente Concluído e Homologado pelo Operador (OK).
- **Data de Início**: 2026-10-29
- **Data de Homologação Final**: 2026-12-14
- **Documento do Plano**: [plano-004-galeria-editorial-firma-casa.md](file:///home/vinicius/.gemini/antigravity/brain/5167f3ab-1edf-4e2f-909a-1a6c469f692b/plano-004-galeria-editorial-firma-casa.md)
- **Objetivo Macro**: Elevar a direção de arte da loja virtual TamborilArt para estética de galeria de arte autoral e mobiliário colecionável (inspiração Firma Casa), removendo ruídos visuais SaaS e colocando a fotografia pura da madeira maciça e raízes centenárias do Cerrado em protagonismo absoluto.

#### Resumo das Fases Executadas:
1. **Fase 1: Desintoxicação Visual e Reformulação do Hero**: Remoção de partículas flutuantes, badges de faísca e ondas SVG em `src/components/Hero.tsx`; adoção de tipografia arquitetônica de galeria e botões de elegância silenciosa.
2. **Fase 2: Redesenho do Grid de Categorias (Home)**: Remoção de gradientes pesados sobre a fotografia em `src/components/home/CategoryGrid.tsx`, adotando fotografia pura com legenda estruturada abaixo da imagem e maior respiro visual.
3. **Fase 3: Reformulação dos Cards de Produtos (Destaques & Catálogo)**: Enquadramento fotográfico `4/3` limpo em `src/components/home/FeaturedProducts.tsx` e `src/components/catalog/ProductCard.tsx`, com "Legenda de Galeria" (madeira, dimensões e exemplar único) e CTAs arquitetônicos.
4. **Fase 4: Transformação da Seção "Valores" em "Manifesto de Ateliê"**: Substituição das caixas com ícones em `src/components/home/BrandValues.tsx` por narrativa editorial horizontal de 4 capítulos (*Resgate Telúrico*, *Escultura Manual*, *Certificação Física*, *Transporte de Obra*) e harmonização de `FounderManifesto.tsx` e `About.tsx`.
5. **Fase 5: QA Técnico, Build e Homologação Local**: `npx tsc --noEmit` (0 erros), `npm run lint` (0 erros) e `npm run build` concluído com sucesso.

---


### ID: PLANO-005 — Arquivamento do PLANO-004, Commits Semânticos e Publicação no GitHub
- **Status do Plano**: Integralmente Concluído e Homologado pelo Operador (OK).
- **Data de Início**: 2026-12-14
- **Data de Homologação Final**: 2026-12-14
- **Documento do Plano**: [plano-005-commits-publish-github.md](file:///home/vinicius/.gemini/antigravity/brain/578de2a4-9367-474c-a2bf-3b8bd2d00571/plano-005-commits-publish-github.md)
- **Objetivo Macro**: Arquivar o `PLANO-004`, auditar QA/segurança local (`tsc`, `eslint`, `vite build`, `.env`) e publicar todas as 54 alterações pendentes em 6 commits semânticos na branch `main` do repositório `https://github.com/vmrsp3/tamboril-verde-weave.git`.

#### Resumo das Fases Executadas:
1. **Fase 1: Cascateamento de Contexto**: Arquivamento do `PLANO-004` em `ARCHIVE_GLOBAL.md` e atualização de `ARCHIVE_STATES.md` e `CURRENT_STATES.md`.
2. **Fase 2: Commits Semânticos em `main`**: Criação dos 6 commits (`942c9eb`, `1786379`, `669eabf`, `66c8d06`, `340060f`, `7e6738b`) agrupados por configuração, domínio/serviços, carrinho, storefront, páginas/rotas e governança.
3. **Fase 3: Publicação em `origin/main`**: `git push origin main` concluído com sucesso (`64b8528..7e6738b`), árvore de trabalho limpa e sincronizada.

---

### ID: PLANO-006 — Publicação da Loja TamborilArt no Cloudflare Pages (`tamborilart.pages.dev`)
- **Status do Plano**: Integralmente Concluído e Homologado pelo Operador (OK).
- **Data de Início**: 2026-12-14
- **Data de Homologação Final**: 2026-12-14
- **Documento do Plano**: [plano-006-deploy-cloudflare-pages.md](file:///home/vinicius/.gemini/antigravity/brain/578de2a4-9367-474c-a2bf-3b8bd2d00571/plano-006-deploy-cloudflare-pages.md)
- **Objetivo Macro**: Criar e publicar a loja virtual TamborilArt no Cloudflare Pages (`tamborilart.pages.dev`) conectada ao repositório `vmrsp3/tamboril-verde-weave` (`main`), garantindo build reproduzível com `npm ci && npm run build`.

#### Resumo das Fases Executadas:
1. **Fase 1: Governança & Cascateamento**: Arquivamento do `PLANO-005` e atualização de `CURRENT_STATES.md`, `ARCHIVE_STATES.md` e governança MCP (`cloudflare_cloudflare`).
2. **Fase 2: Criação e Deploy no Cloudflare Pages**: Criação do projeto `tamborilart` conectado a `vmrsp3/tamboril-verde-weave` (`main`) e execução do primeiro deploy de produção (`6b5dfeb7-460a-4d3d-ad02-58367fde3b5b`), contornando o conflito entre `bun.lockb` e `package-lock.json` via `SKIP_DEPENDENCY_INSTALL=true` e `build_command: "npm ci && npm run build"`.
3. **Fase 3: Validação de Produção**: Verificação HTTP 200 da URL publicada (`https://tamborilart.pages.dev`) em `/` e `/catalogo` e registro oficial em `CURRENT_STATES.md`.

---


### ID: PLANO-008 — Rollback ao Estado Anterior da Loja TamborilArt (`7e6738b`) e Validação Local
- **Status do Plano**: Integralmente Concluído e Homologado pelo Operador (OK).
- **Data de Início**: 2026-12-15
- **Data de Homologação Final**: 2026-12-15
- **Documento do Plano**: [plano-008-rollback-estado-anterior.md](file:///home/vinicius/.gemini/antigravity/brain/5a945a79-892d-403c-b9fd-75254759df30/plano-008-rollback-estado-anterior.md)
- **Objetivo Macro**: Reverter as alterações não commitadas do `PLANO-007` com backup reversível em `git stash`, restaurar integralmente a loja comercial anterior (`7e6738b`), reconciliar os arquivos de estado preservando `PLANO-005`/`PLANO-006` e o mockup de referência [1.html](file:///home/vinicius/Área%20de%20trabalho/1.html), e validar o build local.

#### Resumo das Fases Executadas:
1. **Fase 1: Backup e Restauração**: Criação do backup `stash@{0}: On main: backup-plano-007-antes-rollback` e retorno limpo do código e das 6 skills ao commit `7e6738b`.
2. **Fase 2: Reconciliação dos Estados**: Atualização de `ARCHIVE_GLOBAL.md`, `ARCHIVE_STATES.md` e `CURRENT_STATES.md`.
3. **Fase 3: QA Local**: `npm run lint` (0 erros), `npx tsc --noEmit` (0 erros) e `npm run build` concluído com sucesso (`7.92s`).

---

### ID: PLANO-009 — Substituição do Favicon da Guia do Navegador e do Ícone de Folha pelo Emblema Oficial da TamborilArt
- **Status do Plano**: Integralmente Concluído e Homologado pelo Operador (OK).
- **Data de Início**: 2026-12-15
- **Data de Homologação Final**: 2026-12-15
- **Documento do Plano**: [plano-009-icone-oficial-tamborilart.md](file:///home/vinicius/.gemini/antigravity/brain/5a945a79-892d-403c-b9fd-75254759df30/plano-009-icone-oficial-tamborilart.md)
- **Objetivo Macro**: Remover o favicon herdado de outro projeto e o ícone genérico de folha (`<Leaf />`), substituindo-os pelo emblema oficial da árvore dourada da TamborilArt (sem texto) na guia do navegador e no logo de Header/Footer.

#### Resumo das Fases Executadas e Homologadas:
1. **Fase 1: Cascateamento de Contexto**: Arquivamento do `PLANO-008` em `ARCHIVE_GLOBAL.md` e atualização dos estados para `PLANO-009`.
2. **Fase 2: Geração Determinística dos Ativos**: Recorte seguro do emblema dourado (`src/assets/logo.jpg`, `y<=739` sem vazamento de texto) gerando `public/favicon.ico`, `public/favicon-32x32.png`, `public/favicon-192x192.png`, `public/apple-touch-icon.png`, `public/og-logo.jpg` e `src/assets/tamboril-icon.png` (`512x512`).
3. **Fase 3: Atualização da Marca no HTML e Componentes**: Substituição dos favicons/OG tags em `index.html` e substituição do `<Leaf />` em `src/components/Header.tsx` e `src/components/Footer.tsx` pelo medalhão circular com `tamborilIcon`.
4. **Fase 4: Validação Técnica e Visual**: Conferência visual das imagens geradas, `npm run lint` (0 erros), `npx tsc --noEmit` (0 erros) e `npm run build` concluído com sucesso (`6.17s`).

---

### ID: PLANO-010 — Integração Padrão-Ouro TamborilArt ↔ Sistema Encripta (Cloudflare Pages Functions + D1)
- **Status do Plano**: Integralmente Concluído e Publicado em Produção.
- **Data de Início**: 2026-12-15
- **Data de Publicação Final**: 2026-12-22
- **Documento do Plano**: [plano-010-integracao-encripta-padrao-ouro.md](file:///home/vinicius/.gemini/antigravity/brain/5a945a79-892d-403c-b9fd-75254759df30/plano-010-integracao-encripta-padrao-ouro.md)
- **Objetivo Macro**: Implementar arquitetura BFF em Cloudflare Pages Functions + Cloudflare D1 (`migrations/0001_encripta_integration.sql`), receptor de webhook HMAC-SHA256 idempotente, Pull API com `ETag`/`304`, painel administrativo `/admin` com criptografia AES-256-GCM para as 15 variáveis padrão-ouro, galeria multimídia com 4 providers de vídeo, suporte a grade/variações, cupons e checkout canônico.

---

### ID: PLANO-011 — Alinhamento de Mídia, Categorias e Pull API no Padrão de Mercado
- **Status do Plano**: Integralmente Concluído e Publicado em Produção.
- **Data de Início**: 2026-12-15
- **Data de Publicação Final**: 2026-12-22
- **Documento do Plano**: [plano-011-alinhamento-midia-categorias-padrao-mercado.md](file:///home/vinicius/.gemini/antigravity/brain/5a945a79-892d-403c-b9fd-75254759df30/plano-011-alinhamento-midia-categorias-padrao-mercado.md)
- **Objetivo Macro**: Adicionar `image_url`/`description` em `catalog_categories` (`0002_category_media.sql`), suportar envelope `data` na Pull API, derivar capas e `product_count` reais via SQL, eliminar repetição de `/og-logo.jpg` e Unsplash fixo via `ProductImageFallback`, fallback de destaques na Home e rota automática `/v1/promotions/validate`.

---

### ID: PLANO-012 — Ocultação, Remoção e Reconciliação de Produtos e Categorias
- **Status do Plano**: Integralmente Concluído e Publicado em Produção.
- **Data de Início**: 2026-12-21
- **Data de Publicação Final**: 2026-12-22
- **Documento do Plano**: [plano-012-ocultacao-remocao-produtos-categorias.md](file:///home/vinicius/.gemini/antigravity/brain/5a945a79-892d-403c-b9fd-75254759df30/plano-012-ocultacao-remocao-produtos-categorias.md)
- **Objetivo Macro**: Implementar *mark-and-sweep* na Pull API e em `catalog.full_sync` multi-lote, flags de visibilidade e anti-ressurreição temporal (`source_updated_at`), migration `0003_catalog_visibility_lifecycle.sql`, eventos `category.upserted`/`category.deleted` com cascata, ocultação automática de categorias órfãs, ação de limpeza/reimportação no `/admin` e guarda anti-mock no frontend quando `source === 'encripta'`.

---

### ID: PLANO-013 — Blindagem de Segurança Pré-Produção (Front-End, APIs BFF, Checkout & /admin)
- **Status do Plano**: Integralmente Concluído e Publicado em Produção.
- **Data de Início**: 2026-12-21
- **Data de Publicação Final**: 2026-12-22
- **Documento do Plano**: [plano-013-blindagem-seguranca-pre-producao.md](file:///home/vinicius/.gemini/antigravity/brain/5a945a79-892d-403c-b9fd-75254759df30/plano-013-blindagem-seguranca-pre-producao.md)
- **Objetivo Macro**: Recálculo autoritativo de preços/estoque/cupons no D1 e `status: "pending"` forçado em `/api/checkout/orders`, remoção de inputs de cartão em claro (PCI-DSS) e PIX fictício, eliminação de PII em `localStorage`, minimização de `/api/catalog/manifest` e `/api/admin/auth/me`, rate-limit SHA-256 (`HTTP 429`) via `0004_security_rate_limit.sql`, sanitização de bundle `/admin`, whitelist HTTPS de `<iframe>` com `sandbox`, `public/_headers` (CSP/HSTS/`X-Robots-Tag`) e `public/robots.txt`.

---

### ID: PLANO-014 — Reformulação Incremental de Comunicação v2 + Preservação do Catálogo Comercial
- **Status do Plano**: Integralmente Concluído e Homologado pelo Operador (OK).
- **Data de Início**: 2026-12-22
- **Data de Homologação Final**: 2026-12-22
- **Documento do Plano**: [plano-014-reformulacao-v2.md](file:///home/vinicius/.gemini/antigravity/brain/f45741bd-4878-432b-878a-e412c15ab0c0/plano-014-reformulacao-v2.md)
- **Objetivo Macro**: Aplicar a nova comunicação v2 da Tamboril de forma incremental sobre a base existente (identidade chiaroscuro, fontes, emblema, rotas e integração Encripta/D1 preservados), incorporando a pilha interativa de 4 fotos reais do ateliê no Hero, mantendo integralmente os elementos comerciais de catálogo proprietário (`/catalogo`, MegaMenu `Categorias`, sacola, `CategoryGrid`, `FeaturedProducts` e `installmentPrice`) e concentrando o contato direto de WhatsApp no balão flutuante.

#### Resumo das Entregas Homologadas:
1. **Ativos reais & Open Graph**: Inclusão das 4 fotos reais do ateliê na ordem validada (`src/assets/atelie/01..04-*.jpg`, preservando placa desfocada na foto 04) e `public/og-atelie.jpg`.
2. **Hero & Pilha Interativa**: Novo componente `AtelierPhotoStack.tsx` com navegação por clique/toque, swipe, setas (`44×44px`), teclado, contador `1 de 4`, legenda, dica e suporte a `prefers-reduced-motion`; faixa de 4 informações factuais e SEO/OG v2 em `index.html`.
3. **Linguagem v2 & Seções**: Manifesto curto e sobre o ateliê (`#atelie`) com link `Conheça o manifesto completo` direcionando para `/sobre` (foto e texto integral do fundador preservados), `Processo` (`#processo`), `Sob medida` (`#sob-medida`), `Contato` (`#contato`) com endereço completo (`Avenida Jerusalem, 592, Iporá, GO, CEP 76200-000`), remoção de `encripta@encripta.site` e `Clube de Colecionadores`, e atualização do Pinterest para `https://pin.it/7MwMtzUOG`.
4. **Catálogo Comercial & WhatsApp Flutuante**: Preservação integral de `CATEGORIES`, `CATEGORY_GROUPS`, `PRODUCTS_DATA` fallback local, `installmentPrice`, MegaMenu `Categorias` (fundo sólido opaco + guarda de hover/click `350ms`), `CartSheet` (`z-[60]`), `CategoryGrid`, `FeaturedProducts` e páginas internas; remoção dos CTAs redundantes de WhatsApp (`Header`, `Hero`, `CategoriesMegaMenu`, `BrandValues`, `Footer`, `About`) mantendo o balão flutuante `FloatingWhatsApp.tsx`.
5. **QA Local**: `npm run typecheck` (0 erros em `app` e `functions`), `npm run lint` (0 erros), `npm test` (6/6 suites, 19/19 testes), `npm run build` limpo e pré-visualização desktop/mobile conferida.

---

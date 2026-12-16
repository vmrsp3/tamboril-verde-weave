# CURRENT_STATES.md - Hot Storage (Foco Operacional)

## Metadados do Projeto
- **Projeto**: Loja Virtual Oficial TamborilArt (`tamboril-verde-weave`)
- **Objetivo Central**: Manter a base comercial da loja virtual TamborilArt (identidade escura chiaroscuro, dourado e tipografia serifada clássica com forte apelo de e-commerce e vitrine), a partir do estado restaurado `7e6738b` + emblema oficial (`PLANO-009`), implementando a arquitetura padrão-ouro de integração com o Sistema Encripta (`PLANO-010` — Cloudflare Pages Functions + D1).
- **Última Atualização**: 2026-12-15

---

## Governança de MCPs por Demanda Eminente
- **MCPs Necessários na Fase Local Atual**: Nenhum servidor MCP externo (operações locais via Node, Vite, Vitest, Wrangler D1 local e Pages Dev).
- **MCPs Dispensados / Inativos**:
  - `cloudflare_cloudflare`: Dispensado na fase local (reativar somente após aprovação do operador para provisionar o banco D1 remoto e fazer deploy em produção).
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
- **Plano Ativo**: `ID: PLANO-011` — Alinhamento de Mídia, Categorias e Pull API no Padrão de Mercado (TamborilArt ↔ Sistema Encripta)
- **Documento do Plano**: [plano-011-alinhamento-midia-categorias-padrao-mercado.md](file:///home/vinicius/.gemini/antigravity/brain/5a945a79-892d-403c-b9fd-75254759df30/plano-011-alinhamento-midia-categorias-padrao-mercado.md)
- **Plano Base Anterior (Concluído localmente — aguardando OK final junto ao PLANO-011)**: `ID: PLANO-010` — [plano-010-integracao-encripta-padrao-ouro.md](file:///home/vinicius/.gemini/antigravity/brain/5a945a79-892d-403c-b9fd-75254759df30/plano-010-integracao-encripta-padrao-ouro.md)
- **Estado**: Implementação local concluída e validada (`0002_category_media.sql`, `typecheck`, `lint`, `build`, 13/13 testes Vitest, dados locais do D1 preservados). Aguardando revisão local e **OK** do operador antes de commit/push/deploy remoto.
- **URL Oficial em Produção (anterior aos ajustes locais)**: https://tamborilart.pages.dev
- **Referência Visual/Comercial para Futuras Edições**: [1.html](file:///home/vinicius/Área%20de%20trabalho/1.html)
- **Histórico Macro Anterior**: [ARCHIVE_GLOBAL.md](file:///home/vinicius/HDFedora/Projetos/tamboril-verde-weave/ARCHIVE_GLOBAL.md) (`ID: PLANO-001` a `PLANO-006`, `PLANO-008`, `PLANO-009`).

---

## Fases do Plano de Ação em Andamento (ID: PLANO-011)

- Fase 1: Governança de estado, migration D1 `0002_category_media.sql`, loader multi-migration nos testes e extensão dos tipos compartilhados. (Concluída localmente — aguardando OK)
- Fase 2: Pull API (`data`), derivação automática de capa de categoria, `product_count` real em SQL e fallback de `/v1/promotions/validate`. (Concluída localmente — aguardando OK)
- Fase 3: Vitrine padrão de mercado sem fotos falsas do Unsplash, sem repetição de `/og-logo.jpg`, fallback da Home e metadados condicionais. (Concluída localmente — aguardando OK)
- Fase 4: Melhoria de UX no login `/admin` (mostrar/ocultar senha + `.trim()` defensivo). (Concluída localmente — aguardando OK)
- Fase 5: Testes Vitest (5 arquivos / 13 testes), migration local não-destrutiva no D1 e auditoria final (`typecheck`, `lint`, `build`, `test`). (Concluída localmente — aguardando OK)

---

## Registro de Auto-Aprimoramento (Self-Annealing)
- **Contrato Real da Pull API Encripta (`data`)**: A resposta real do Encripta em `/v1/catalog` e `/v1/categories` encapsula o array na chave `data`; `encriptaPull.ts` passou a aceitar `data || items || products` (e `data || categories || items`), além de derivar `product_count` e `image_url` diretamente dos produtos ativos no D1 quando omitidos.
- **Higiene Visual Sem Placeholders Enganosos**: Substituir `media` vazia por `/og-logo.jpg` ou categorias sem capa por foto hardcoded de móveis do Unsplash distorce a vitrine; usar `ProductImageFallback` neutro e card editorial tipográfico mantém fidelidade de catálogo.
- **Rollback do `PLANO-007` (Direção Visual e Apelo Comercial)**: A versão do `PLANO-007` (tema claro) perdeu o apelo comercial e assumiu aparência de blog informativo. Futuras edições partem de `7e6738b` preservando o esquema escuro + dourado + `Playfair Display` e o padrão de loja/vitrine de [1.html](file:///home/vinicius/Área%20de%20trabalho/1.html).
- **Recorte Seguro do Emblema Oficial**: Em `src/assets/logo.jpg` (`1600×1336`), o emblema dourado ocupa `x=[558..1030], y=[327..731]` e o texto `TAMBORIL` inicia em `y=802`. Recortar estritamente `y<=739` e centralizar em canvas quadrado preenchido com a cor de fundo da marca evita vazamento de letras no favicon e evita corte de galhos no recorte circular (`rounded-full`) do Header/Footer.
- **Compatibilidade `vitest` com `vite@^5`**: `vitest@5.x` exige `vite>=6.4`; fixar `vitest@^3` (`3.2.7`) resolve a árvore de dependências sem conflitos com `vite@5.4.19`.
- **D1 Determinístico em Testes via `node:sqlite`**: Node 22 fornece `DatabaseSync` nativo com suporte a parâmetros posicionais `?1, ?2...` compatíveis com Cloudflare D1, permitindo executar `migrations/0001_encripta_integration.sql` real em memória no Vitest.
- **Comparação em Tempo Constante Portável**: Implementação em `functions/_lib/crypto.ts` usando apenas `Web Crypto` + XOR de bytes `Uint8Array` evita dependência de `node:crypto`, garantindo execução idêntica no Worker Cloudflare e no Vitest.
- **Correção Completa dos 14 Erros Pré-existentes de TypeScript**: `npx tsc -p tsconfig.app.json --noEmit` e `npx tsc -p tsconfig.functions.json --noEmit` agora passam ambos com 0 erros após alinhar `Checkout.tsx`, `OrderConfirmation.tsx`, `orderService.ts` e `order.ts`.
- **Conflito de Lockfiles no Cloudflare Pages Build v2 (`bun.lockb` vs `package-lock.json`)**: Resolvido no `PLANO-006` com `SKIP_DEPENDENCY_INSTALL=true` e `build_command: "npm ci && npm run build"`.

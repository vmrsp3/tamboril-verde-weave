# CURRENT_STATES.md - Hot Storage (Foco Operacional)

## Metadados do Projeto
- **Projeto**: Loja Virtual Oficial TamborilArt (`tamboril-verde-weave`)
- **Objetivo Central**: Transformar a aplicação em e-commerce focado em geração de valor de mercado e faturamento, preservando o branding autêntico e preparando a base para integração com o Sistema Encripta.
- **Última Atualização**: 2026-12-14

---

## Governança de MCPs por Demanda Eminente
- **Status dos MCPs no Workspace (.agents/mcp_config.json)**:
  - Nenhum servidor MCP externo de banco de dados analítico ou nuvem é necessário para a fase atual (frontend estático/local da loja).
- **MCPs Desativados (`"disabled": true` em `mcp_config.json`)**:
  - `data-agent-kit-plugin_dak-*` (`dak-notebook`, `dak-viz`, `dak-bigquery`, `dak-gcs`, `dak-kc`) - Marcados com `disabled: true`.
  - `datacloud_*` (`datacloud_bigquery_remote`, `datacloud_gcs_remote`, `datacloud_knowledge_catalog_remote`) - Declarados inativos.
  - `meta-social-technologies` - Declarado inativo (desnecessário para o desenvolvimento da loja).
  - `google-cloud-developer_developer-knowledge` - Declarado inativo.
- **MCPs de Apoio Sob Demanda**:
  - `chrome-devtools` (auditoria de responsividade, layout e performance).

---

## Skills Locais do Projeto (.agents/skills/)
1. `arch-guard`: Diretrizes inegociáveis de posicionamento comercial, conversão, segurança e proibição de rotas conceituais inúteis.
2. `ui-patterns`: Padrões shadcn/ui, Tailwind CSS, responsividade mobile e tokens visuais HSL da TamborilArt.
3. `catalog-curation`: Curadoria e modelagem de produtos (categorias oficiais, especificações de madeira maciça, certificação e peças únicas).
4. `ecommerce-flow`: Regras de carrinho persistente, cálculo de frete especializado de móveis pesados, checkout assistido/direto e gestão de pedidos.
5. `encripta-integration`: Contratos de dados TypeScript e camada de serviços desacoplada (API-Ready) para futura integração com o Sistema Encripta.
6. `qa-testing`: Procedimentos locais de qualidade, verificação de tipagem TypeScript (`tsc --noEmit`), linter e validação de build de produção (`npm run build`).

---

## Status Operacional Atual
- **Plano Ativo**: `ID: PLANO-005` — Arquivamento do PLANO-004, Commits Semânticos e Publicação no GitHub (`origin/main`).
- **Documento do Plano**: [plano-005-commits-publish-github.md](file:///home/vinicius/.gemini/antigravity/brain/578de2a4-9367-474c-a2bf-3b8bd2d00571/plano-005-commits-publish-github.md)
- **Estado**: Aprovado pelo Operador — Em execução (Commits Semânticos & Publicação em `origin/main`).
- **Histórico Macro Anterior**: [ARCHIVE_GLOBAL.md](file:///home/vinicius/HDFedora/Projetos/tamboril-verde-weave/ARCHIVE_GLOBAL.md) (`ID: PLANO-001`, `ID: PLANO-002`, `ID: PLANO-003`, `ID: PLANO-004`).

---

## Fases do Plano de Ação em Andamento (ID: PLANO-005)

- Fase 1: Arquivamento do `PLANO-004` em `ARCHIVE_GLOBAL.md` e atualização dos arquivos de estado (`CURRENT_STATES.md`, `ARCHIVE_STATES.md`).
- Fase 2: Execução de 6 commits semânticos agrupados por módulo (54 arquivos, QA e auditoria `.env` aprovados).
- Fase 3: Publicação (`git push origin main`) em `https://github.com/vmrsp3/tamboril-verde-weave.git` e validação de sincronização.

---

## Registro de Auto-Aprimoramento (Self-Annealing)
- **Desintoxicação Visual e Legenda de Museu**: A eliminação de partículas douradas flutuantes, badges com ícone de faísca e caixas estilo SaaS permitiu que a fotografia da madeira maciça bruta e centenária do Cerrado assumisse o protagonismo visual absoluto, transformando a TamborilArt em uma autêntica galeria de arte colecionável com a sofisticação silenciosa da Firma Casa.
- **Purificação da Página Sobre (`src/pages/About.tsx`)**: Remoção completa do banner ilustrativo 3D do Cerrado (`tree-cerrado.jpg`), preservando estritamente a fotografia real de ateliê do fundador e eliminando ruídos gráficos artificiais do bundle de produção.
- **Sintaxe de Fechamento**: Correção imediata de fragmento duplicado no rodapé do `ProductCard.tsx` durante o ciclo de validação do ESLint.

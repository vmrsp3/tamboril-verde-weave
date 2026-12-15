---
name: qa-testing
description: >-
  Procedimentos de teste, verificação de qualidade, análise estática de tipos e auditoria de build local da TamborilArt. Ative antes de concluir etapas, realizar commits ou validar rotinas comerciais.
---

# Regras Operacionais: QA & Testing (TamborilArt)

## Contexto Técnico Detectado
- **Framework**: Vite + React 18 + TypeScript + ESLint
- **Diretriz Técnica Global**: Self-Annealing Loop e Execução Determinística

## Checklist Obrigatório de Pré-Validação
Antes de marcar qualquer etapa como concluída no `CURRENT_STATES.md`, execute localmente:

1. **Checagem de Tipagem TypeScript**:
   ```bash
   npx tsc --noEmit
   ```
   *Critério*: Zero erros de compilação ou inferência `any` não justificada.

2. **Linter de Código**:
   ```bash
   npm run lint
   ```
   *Critério*: Nenhuma violação grave de regras ESLint ou hooks do React.

3. **Validação de Build de Produção**:
   ```bash
   npm run build
   ```
   *Critério*: Geração limpa do pacote na pasta `dist/` sem dependências quebradas.

4. **Auditoria de Responsividade & Acessibilidade**:
   - Layout utilizável e fluido em larguras móveis (375px), tablets (768px) e desktops (1280px+).
   - Botões e elementos interativos com área de toque mínima de 44x44px.
   - Contraste legível sobre os tons de fundo da marca (`tamboril-cream`, `tamboril-earth`).

## Resolução de Falhas (Self-Annealing Loop)
Se qualquer comando falhar:
1. Isole a mensagem de erro exata e o traceback.
2. Aplique a correção cirúrgica no código local.
3. Re-execute o comando até comprovar 100% de sucesso.
4. Documente o aprendizado no `CURRENT_STATES.md` caso afete decisões futuras.

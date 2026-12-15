---
name: ui-patterns
description: >-
  Padrões de design system, componentes shadcn/ui, Tailwind CSS e paleta de cores HSL da TamborilArt. Ative ao criar, refatorar ou estilizar componentes visuais.
---

# Regras Operacionais: UI Patterns (TamborilArt)

## Contexto Técnico Detectado
- **Framework & CSS**: React 18, Tailwind CSS 3.4, Lucide React
- **Design Tokens HSL**: Definidos em `src/index.css` (ex.: `--tamboril-gold`, `--tamboril-earth`, `--tamboril-sage`, `--tamboril-cream`, `--tamboril-obsidian`, `--tamboril-graphite`)
- **Estética Chiaroscuro**: Alto contraste entre o preto profundo de estúdio (`obsidian`/`charcoal`) e o âmbar dourado (`gold`), alinhado à fotografia oficial do fundador e ao luxo atemporal da madeira maciça.
- **Diretórios Chave**: `src/components/`, `src/components/ui/`

## Padrões Obrigatórios
1. **Composição shadcn/ui**: Utilize os componentes de `src/components/ui/` combinados com `cn()` de `src/lib/utils.ts`.
2. **Tokens de Cor Tamboril**: Sempre utilize as classes de cores semânticas da marca (`bg-tamboril-earth`, `text-tamboril-gold`, `border-tamboril-sage/20`) para manter coerência visual.
3. **Responsividade Mobile-First**: Todos os layouts devem se adaptar fluidamente a smartphones e telas amplas.

## Comandos Úteis
- Build: `npm run build`
- Dev server: `npm run dev`

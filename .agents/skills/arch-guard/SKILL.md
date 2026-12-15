---
name: arch-guard
description: >-
  Regras inegociáveis de arquitetura comercial, segurança e conversão da loja virtual TamborilArt. Ative para validar limites de escopo e integridade do projeto.
---

# Regras Operacionais: Arch-Guard (TamborilArt)

## Contexto Técnico Detectado
- **Posicionamento**: E-commerce de alto valor de mercado, peças exclusivas de arte em madeira e raízes do Cerrado.
- **Foco Primário**: Conversão, geração de valor de marca, vendas diretas e faturamento.

## Padrões Obrigatórios
1. **Comercial Primeiro**: Todo elemento na tela deve contribuir para a experiência de compra, percepção de luxo/autenticidade ou conversão comercial.
2. **Eliminação de Utopismo Vazio**: Evitar discursos puramente conceituais sem chamada à ação ("Sonhando agora", "Germinando"). A sustentabilidade e o Cerrado entram como comprovação de valor e nobreza da matéria-prima.
3. **Segurança de Dados**: Jamais versionar segredos ou arquivos `.env`. Todos os arquivos intermediários devem permanecer em `.tmp/`.

## Restrições Críticas
- NUNCA introduzir rotas ou páginas contemplativas que não conversem com o catálogo, produto ou processo de compra.
- NUNCA realizar alterações de código sem plano aprovado em `CURRENT_STATES.md`.

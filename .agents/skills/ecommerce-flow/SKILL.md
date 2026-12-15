---
name: ecommerce-flow
description: >-
  Regras, estados e fluxos de e-commerce da TamborilArt: carrinho de compras, cálculo de frete especializado de móveis, checkout assistido/direto e gestão de pedidos. Ative ao implementar ou alterar rotinas de carrinho, frete, pagamento ou checkout.
---

# Regras Operacionais: E-Commerce Flow (TamborilArt)

## Contexto Técnico Detectado
- **Frontend**: React 18, React Router DOM, TanStack React Query, LocalStorage / Context API
- **Modelagem Comercial**: Venda de mobiliário de alto valor, peças únicas em madeira nobre e itens de iluminação/decoração.
- **Diretórios Chave**: `src/components/cart/`, `src/components/checkout/`, `src/services/`

## Padrões Obrigatórios

### 1. Gestão do Carrinho (Cart State)
- **Persistência Local**: O carrinho deve persistir no `localStorage` do cliente para evitar perda de itens entre sessões.
- **Validação de Quantidade em Peças Únicas**:
  - Para produtos marcados como `isUnique: true` (peça única numerada), a quantidade máxima permitida no carrinho é estritamente **1**. O seletor de quantidade deve ser desativado ou substituído pelo badge "Peça Única Exclusiva".
  - Se outro usuário tentar adquirir a mesma peça ou se ela for reservada, o sistema deve exibir aviso visual claro.

### 2. Cálculo de Frete Especializado
- Móveis de raiz e madeira maciça possuem alto peso e volume cúbico, demandando transporte rodoviário especializado / transportadora dedicada.
- O cálculo de frete deve considerar:
  - CEP de destino.
  - Peso estimado e cubagem das peças selecionadas.
  - Opções de entrega: *Transportadora Especializada* (com seguro de carga integral) ou *Retirada no Ateliê* (Iporá - GO).

### 3. Fluxo de Checkout e Fechamento
- **Checkout Híbrido**:
  1. *Checkout Digital*: Captura de dados de entrega e faturamento (Nome, CPF/CNPJ, E-mail, Telefone/WhatsApp, Endereço completo).
  2. *Pagamento Facilitado*: PIX com desconto à vista e Cartão de Crédito parcelado.
  3. *Fechamento Assistido por Concierge*: Opção de enviar o pedido formatado diretamente para atendimento especializado via WhatsApp com um clique, pré-preenchendo itens, endereço e número do pedido para atendimento VIP.

## Restrições Críticas
- NUNCA permitir checkout sem validação prévia de endereço e telefone/WhatsApp de contato.
- NUNCA redefinir o carrinho após falha de submissão sem consentimento do usuário.

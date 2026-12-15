---
name: encripta-integration
description: >-
  Diretrizes de modelagem, contratos de dados e arquitetura de integração da loja TamborilArt com o Sistema Encripta. Ative ao desenhar APIs, tipos de produtos, pedidos ou estoque.
---

# Regras Operacionais: Encripta-Integration (TamborilArt)

## Contexto Técnico Detectado
- **Sistema Alvo**: Sistema Encripta (`/home/vinicius/HDFedora/Projetos/Encripta sistema/`).
- **Objetivo**: Gestão comercial de ponta a ponta (catálogo, estoque, pedidos, clientes e faturamento).

## Padrões Obrigatórios
1. **Modelagem de Tipos Estrita (`src/types/`)**:
   - Manter interfaces TypeScript bem definidas para `Product`, `Category`, `Order`, `Customer`, `StockStatus`.
2. **Camada de Serviço Abstraída (`src/services/`)**:
   - Todo acesso a dados deve passar por adaptadores/serviços que possam operar em modo mock local ou conectar-se à API REST/GraphQL do Encripta via variáveis de ambiente.
3. **Gestão de Peças Únicas**:
   - Por se tratar de arte em madeira maciça com peças exclusivas, a arquitetura deve prever reserva e bloqueio de estoque concorrente.

## Restrições Críticas
- NUNCA acoplar a UI diretamente a um banco de dados específico; utilize a camada de serviço intermediária.

---
name: catalog-curation
description: >-
  Diretrizes de curadoria, modelagem de produtos e exibição das peças de marcenaria e arte da TamborilArt. Ative ao cadastrar, modelar ou exibir produtos, categorias e especificações de madeira maciça.
---

# Regras Operacionais: Catalog Curation (TamborilArt)

## Contexto Técnico Detectado
- **Categorias Oficiais da TamborilArt**:
  - `Aparadores` (bordas orgânicas, madeira nobre)
  - `Mesas de Centro & Laterais` (raízes esculturais e tampos maciços)
  - `Luminárias & Arandelas` (iluminação cênica integrada)
  - `Abajures` (design exclusivo com raízes do Cerrado)
  - `Estantes & Prateleiras` (estruturas funcionais em madeira)
  - `Esculturas & Objetos de Arte` (peças contemplativas e de colecionador)

## Padrões de Modelagem da Peça de Arte

Cada item no catálogo deve possuir atributos completos que justificam o alto valor percebido:

```typescript
export interface Product {
  id: string;
  sku: string;
  name: string;
  category: 'aparadores' | 'mesas' | 'luminarias' | 'abajures' | 'estantes' | 'esculturas';
  price: number;
  originalPrice?: number;
  installmentPrice?: {
    installments: number;
    amount: number;
  };
  woodType: string;           // Ex.: Tamboril, Vinhático, Ipê Amarelo, Pequi, Aroeira
  finish: string;             // Ex.: Óleo mineral natural, Cera de abelha, Resina epóxi cristal
  dimensions: {
    length: number;           // Comprimento em cm
    width: number;            // Largura em cm
    height: number;           // Altura em cm
    topThickness?: number;    // Espessura do tampo em cm
  };
  weightKg: number;           // Peso estimado em kg para frete
  isUnique: boolean;          // Peça única numerada
  serialNumber?: string;      // Ex.: "TAM-2026-089"
  hasCertificate: boolean;    // Certificado de autenticidade e origem sustentável
  availability: 'in_stock' | 'made_to_order' | 'sold';
  leadTimeDays?: number;      // Prazo de confecção (se sob encomenda)
  images: string[];
  description: string;
  storytelling: string;       // Origem da madeira e processo de resgate ecológico
}
```

## Padrões Visuais de Exibição (PDP & Card)
1. **Fotografia e Zoom**: Suporte a galeria com imagens de alta resolução evidenciando veios, nós e ranhuras naturais da madeira.
2. **Badge de Certificação**: Destacar visualmente o selo de *"Origem Sustentável / Resgate do Cerrado"* e *"Certificado de Autenticidade"*.
3. **Filtros do Catálogo**: Permitir filtragem por Categoria, Faixa de Preço, Tipo de Madeira e Disponibilidade (Pronta Entrega vs Sob Encomenda).

## Restrições Críticas
- NUNCA exibir produto sem informar claramente dimensões e tipo de madeira.
- NUNCA ocultar o status de disponibilidade (peça única vendida deve exibir badge "Vendido / Obra no Acervo Particular").

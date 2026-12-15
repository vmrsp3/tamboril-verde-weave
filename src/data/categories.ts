import { 
  TreePine, 
  Sparkles, 
  Flower2, 
  Wrench, 
  Lamp, 
  Shirt, 
  Coffee, 
  Layers, 
  Armchair, 
  KeyRound, 
  Footprints, 
  Wallet,
  LucideIcon
} from 'lucide-react';
import { ProductCategory } from '@/types/product';

export interface CategoryItem {
  slug: ProductCategory;
  name: string;
  sub: string;
  icon: LucideIcon;
}

export interface CategoryGroup {
  title: string;
  description: string;
  categories: CategoryItem[];
}

export const CATEGORY_GROUPS: CategoryGroup[] = [
  {
    title: 'Decorações em Madeira',
    description: 'Nós, relevos e artefatos em madeira nobre',
    categories: [
      {
        slug: 'decoracoes-madeira-pequeno',
        name: 'Decorações em madeira de pequeno porte',
        sub: 'Centros de mesa, nós e artefatos de bancada',
        icon: TreePine,
      },
      {
        slug: 'decoracoes-madeira-medio',
        name: 'Decorações em madeira de médio porte',
        sub: 'Esculturas orgânicas e painéis murais',
        icon: Sparkles,
      },
      {
        slug: 'suporte-vasos',
        name: 'Suporte para vasos',
        sub: 'Bases e pedestais orgânicos para plantas',
        icon: Flower2,
      },
    ],
  },
  {
    title: 'Linha Industrial',
    description: 'Fusão de madeira resgatada & metalurgia',
    categories: [
      {
        slug: 'decoracoes-industriais-pequeno',
        name: 'Decorações industriais de pequeno porte',
        sub: 'Luminárias de mesa e adornos em metal',
        icon: Wrench,
      },
      {
        slug: 'decoracoes-industriais-medio',
        name: 'Decorações industriais de médio porte',
        sub: 'Pendentes cênicos & iluminação de chão',
        icon: Lamp,
      },
      {
        slug: 'araras-gancheiros',
        name: 'Araras e gancheiros',
        sub: 'Cabideiros e araras compactas autorais',
        icon: Shirt,
      },
    ],
  },
  {
    title: 'Mobiliário Compacto',
    description: 'Peças funcionais e proporções refinadas',
    categories: [
      {
        slug: 'mesinhas-centro',
        name: 'Mesinhas de centro',
        sub: 'Tampos maciços e mesas laterais de apoio',
        icon: Coffee,
      },
      {
        slug: 'aparadores-criados',
        name: 'Aparadores e criados mudo',
        sub: 'Criados suspensos & aparadores slim',
        icon: Layers,
      },
      {
        slug: 'bancos-poltronas',
        name: 'Bancos e poltronas',
        sub: 'Assentos anatômicos em tora e banquetas',
        icon: Armchair,
      },
    ],
  },
  {
    title: 'Utilitários & Lifestyle',
    description: 'Organização inteligente e itens de bolso',
    categories: [
      {
        slug: 'porta-chaves-objetos',
        name: 'Porta chaves e porta objetos',
        sub: 'Fixação magnética e bandejas valet',
        icon: KeyRound,
      },
      {
        slug: 'sapateiras',
        name: 'Sapateiras',
        sub: 'Bancos sapateira e módulos de entrada',
        icon: Footprints,
      },
      {
        slug: 'acessorios-carteiras',
        name: 'Acessórios, Carteiras e porta cartões',
        sub: 'Carteiras slim em lâmina nobre & couro',
        icon: Wallet,
      },
    ],
  },
];

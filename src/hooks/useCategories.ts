import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Layers, LucideIcon, Sparkles } from 'lucide-react';
import { CATEGORY_GROUPS } from '@/data/categories';
import { productService, StoreCategoryItem } from '@/services/productService';

export interface DynamicCategoryNavItem {
  slug: string;
  name: string;
  sub: string;
  icon: LucideIcon;
  subcategories?: StoreCategoryItem[];
}

export interface DynamicCategoryGroup {
  title: string;
  description: string;
  categories: DynamicCategoryNavItem[];
}

const LOCAL_ICON_BY_SLUG = new Map<string, { icon: LucideIcon; sub: string }>(
  CATEGORY_GROUPS.flatMap((g) =>
    g.categories.map((c) => [c.slug, { icon: c.icon, sub: c.sub }] as const),
  ),
);

export function useCategories() {
  const query = useQuery({
    queryKey: ['store-categories'],
    queryFn: () => productService.getCategoriesWithSource(),
    staleTime: 60_000,
    retry: 1,
  });

  const categories = useMemo(() => query.data?.categories || [], [query.data]);
  const source = query.data?.source || 'local';

  const categoryGroups: DynamicCategoryGroup[] = useMemo(() => {
    if (source === 'local') {
      return CATEGORY_GROUPS;
    }
    if (categories.length === 0) {
      return [];
    }

    // Se todas as categorias dinâmicas coincidirem com grupos fixos conhecidos, usa agrupamento elegante
    if (categories.length <= 4) {
      return [
        {
          title: 'Coleções Oficiais',
          description: 'Curadoria integrada ao Sistema Encripta',
          categories: categories.map((c) => ({
            slug: c.slug,
            name: c.name,
            sub: c.subcategories?.length
              ? c.subcategories.map((s) => s.name).join(' • ')
              : c.tagline,
            icon: LOCAL_ICON_BY_SLUG.get(c.slug)?.icon || Sparkles,
            subcategories: c.subcategories,
          })),
        },
      ];
    }

    // Divide categorias dinâmicas em até 4 colunas equilibradas no Mega Menu
    const chunkSize = Math.ceil(categories.length / 4);
    const groups: DynamicCategoryGroup[] = [];
    for (let i = 0; i < categories.length; i += chunkSize) {
      const slice = categories.slice(i, i + chunkSize);
      groups.push({
        title: groups.length === 0 ? 'Acervo Principal' : `Curadoria ${groups.length + 1}`,
        description: 'Peças disponíveis no catálogo integrado',
        categories: slice.map((c) => ({
          slug: c.slug,
          name: c.name,
          sub: c.subcategories?.length
            ? c.subcategories.map((s) => s.name).join(' • ')
            : LOCAL_ICON_BY_SLUG.get(c.slug)?.sub || c.tagline,
          icon: LOCAL_ICON_BY_SLUG.get(c.slug)?.icon || Layers,
          subcategories: c.subcategories,
        })),
      });
    }
    return groups;
  }, [categories, source]);

  return {
    categories,
    categoryGroups,
    source,
    isLoading: query.isLoading,
  };
}

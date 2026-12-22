import { Product, ProductFilter, ProductCategory } from '@/types/product';
import {
  CatalogProductsResponse,
  EncriptaCategoryItem,
  StoreManifestResponse,
} from '@/types/encripta';
import { PRODUCTS_DATA, CATEGORIES_DATA, CategoryMetadata } from '@/data/products';
import {
  adaptCanonicalProductToStoreProduct,
  adaptLocalProductToCanonicalDefaults,
} from '@/lib/productAdapter';

export interface StoreCategoryItem extends Omit<CategoryMetadata, 'image'> {
  image: string | null;
  slug: string;
  parent_id?: string | null;
  product_count?: number;
  subcategories?: StoreCategoryItem[];
}

export interface PaginatedProductsResult {
  source: 'encripta' | 'local';
  items: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

const DEFAULT_MANIFEST: StoreManifestResponse = {
  connected: false,
  source: 'local',
  currency: 'BRL',
  locale: 'pt-BR',
  checkout_mode: 'native_checkout',
  shipping_origin_zip: '76200000',
};

async function safeFetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const contentType = res.headers.get('Content-Type') || '';
    if (!contentType.includes('application/json')) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

const LOCAL_CAT_BY_SLUG = new Map(CATEGORIES_DATA.map((c) => [c.id, c]));

function mapEncriptaCategoryToStoreCategory(cat: EncriptaCategoryItem): StoreCategoryItem {
  const localMatch = LOCAL_CAT_BY_SLUG.get(cat.slug);
  const count = cat.product_count ?? 0;
  return {
    id: cat.slug || cat.id,
    slug: cat.slug || cat.id,
    name: cat.name,
    tagline:
      localMatch?.tagline ||
      (count > 0 ? `${count} ${count === 1 ? 'item' : 'itens'}` : 'Categoria do Catálogo'),
    description: cat.description || localMatch?.description || '',
    image: cat.image_url || localMatch?.image || null,
    parent_id: cat.parent_id ?? null,
    product_count: count,
    subcategories: Array.isArray(cat.subcategories)
      ? cat.subcategories.map(mapEncriptaCategoryToStoreCategory)
      : [],
  };
}

function filterAndSortLocalProducts(filter?: ProductFilter): PaginatedProductsResult {
  let results = PRODUCTS_DATA.map(adaptLocalProductToCanonicalDefaults);

  if (filter) {
    if (filter.category && filter.category !== 'todas') {
      results = results.filter((p) => p.category === filter.category);
    }
    if (filter.subcategory && filter.subcategory !== 'todas') {
      results = results.filter((p) => p.subcategoryObj?.slug === filter.subcategory);
    }
    if (filter.woodType && filter.woodType !== 'todas') {
      results = results.filter((p) =>
        p.woodType.toLowerCase().includes(filter.woodType!.toLowerCase()),
      );
    }
    if (filter.availability) {
      results = results.filter((p) => p.availability === filter.availability);
    }
    if (filter.inStock) {
      results = results.filter((p) => p.inStock !== false && p.availability !== 'sold');
    }
    if (filter.isUnique !== undefined) {
      results = results.filter((p) => p.isUnique === filter.isUnique);
    }
    if (filter.minPrice !== undefined) {
      results = results.filter((p) => p.price >= filter.minPrice!);
    }
    if (filter.maxPrice !== undefined) {
      results = results.filter((p) => p.price <= filter.maxPrice!);
    }
    if (filter.search?.trim()) {
      const query = filter.search.toLowerCase().trim();
      results = results.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.woodType.toLowerCase().includes(query) ||
          p.description.toLowerCase().includes(query) ||
          p.sku.toLowerCase().includes(query) ||
          Boolean(p.gtin?.toLowerCase().includes(query)) ||
          Boolean(p.brand?.toLowerCase().includes(query)) ||
          Boolean(p.serialNumber?.toLowerCase().includes(query)) ||
          Boolean(p.searchKeywords?.some((kw) => kw.toLowerCase().includes(query))),
      );
    }

    switch (filter.sortBy) {
      case 'price_asc':
        results.sort((a, b) => a.price - b.price);
        break;
      case 'price_desc':
        results.sort((a, b) => b.price - a.price);
        break;
      case 'name':
        results.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'updated_at':
      case 'newest':
        results.sort((a, b) => (b.updatedAt || b.id).localeCompare(a.updatedAt || a.id));
        break;
      case 'featured':
      default:
        results.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
        break;
    }
  }

  const page = Math.max(1, filter?.page || 1);
  const limit = Math.min(100, Math.max(1, filter?.limit || 100));
  const total = results.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const sliced = results.slice((page - 1) * limit, page * limit);

  return {
    source: 'local',
    items: sliced,
    pagination: { page, limit, total, total_pages: totalPages },
  };
}

class ProductService {
  async getStoreManifest(): Promise<StoreManifestResponse> {
    const remote = await safeFetchJson<StoreManifestResponse>('/api/catalog/manifest');
    return remote || DEFAULT_MANIFEST;
  }

  async getProductsPaginated(filter?: ProductFilter): Promise<PaginatedProductsResult> {
    const sp = new URLSearchParams();
    if (filter?.page) sp.set('page', String(filter.page));
    if (filter?.limit) sp.set('limit', String(filter.limit));
    if (filter?.category && filter.category !== 'todas') sp.set('category', filter.category);
    if (filter?.subcategory && filter.subcategory !== 'todas') sp.set('subcategory', filter.subcategory);
    if (filter?.search?.trim()) sp.set('search', filter.search.trim());
    if (filter?.inStock) sp.set('in_stock', 'true');
    if (filter?.updatedSince) sp.set('updated_since', filter.updatedSince);
    if (filter?.sortBy && filter.sortBy !== 'newest') sp.set('sort', filter.sortBy);

    const qs = sp.toString();
    const remote = await safeFetchJson<CatalogProductsResponse>(
      `/api/catalog/products${qs ? `?${qs}` : ''}`,
    );

    if (remote && remote.source === 'encripta') {
      let mapped = (remote.items || []).map(adaptCanonicalProductToStoreProduct);

      // Filtros adicionais locais que não existem como query na Pull API (madeira, unica, faixa de preço)
      if (filter?.woodType && filter.woodType !== 'todas') {
        mapped = mapped.filter((p) =>
          p.woodType.toLowerCase().includes(filter.woodType!.toLowerCase()),
        );
      }
      if (filter?.isUnique !== undefined) {
        mapped = mapped.filter((p) => p.isUnique === filter.isUnique);
      }

      return {
        source: 'encripta',
        items: mapped,
        pagination: remote.pagination,
      };
    }

    return filterAndSortLocalProducts(filter);
  }

  async getProducts(filter?: ProductFilter): Promise<Product[]> {
    const res = await this.getProductsPaginated({
      limit: 100,
      ...filter,
    });
    return res.items;
  }

  async getProductById(id: string): Promise<Product | undefined> {
    return this.getProductBySlug(id);
  }

  async getProductBySlug(slug: string): Promise<Product | undefined> {
    try {
      const res = await fetch(`/api/catalog/products/${encodeURIComponent(slug)}`, {
        headers: { Accept: 'application/json' },
      });
      const contentType = res.headers.get('Content-Type') || '';
      if (contentType.includes('application/json') && (res.ok || res.status === 404)) {
        const remote = (await res.json()) as {
          source?: 'encripta' | 'local';
          product?: Parameters<typeof adaptCanonicalProductToStoreProduct>[0] | null;
        };
        if (remote && remote.source === 'encripta') {
          return remote.product ? adaptCanonicalProductToStoreProduct(remote.product) : undefined;
        }
      }
    } catch {
      // Fallback para dados locais apenas quando a API BFF não estiver acessível
    }

    const found = PRODUCTS_DATA.find((p) => p.slug === slug || p.id === slug || p.sku === slug);
    return found ? adaptLocalProductToCanonicalDefaults(found) : undefined;
  }

  async getFeaturedProducts(): Promise<Product[]> {
    const remote = await safeFetchJson<CatalogProductsResponse>('/api/catalog/products?featured=true&limit=12');
    if (remote && remote.source === 'encripta') {
      if (remote.items && remote.items.length > 0) {
        return remote.items.map(adaptCanonicalProductToStoreProduct);
      }
      // Fallback quando nenhum produto está marcado com featured=true no Encripta
      const latest = await safeFetchJson<CatalogProductsResponse>(
        '/api/catalog/products?limit=6&sort=updated_at',
      );
      return (latest?.items || []).map(adaptCanonicalProductToStoreProduct);
    }
    return PRODUCTS_DATA.filter((p) => p.isFeatured).map(adaptLocalProductToCanonicalDefaults);
  }

  async getCategoriesWithSource(): Promise<{ source: 'encripta' | 'local'; categories: StoreCategoryItem[] }> {
    const remote = await safeFetchJson<{ source: 'encripta' | 'local'; categories: EncriptaCategoryItem[] }>(
      '/api/catalog/categories',
    );
    if (remote && remote.source === 'encripta' && Array.isArray(remote.categories)) {
      return {
        source: 'encripta',
        categories: remote.categories.map(mapEncriptaCategoryToStoreCategory),
      };
    }

    return {
      source: 'local',
      categories: CATEGORIES_DATA.map((cat) => ({
        ...cat,
        slug: cat.id,
        subcategories: [],
      })),
    };
  }

  async getCategories(): Promise<StoreCategoryItem[]> {
    const res = await this.getCategoriesWithSource();
    return res.categories;
  }

  async getCategoryById(categoryId: ProductCategory): Promise<StoreCategoryItem | undefined> {
    const list = await this.getCategories();
    for (const cat of list) {
      if (cat.id === categoryId || cat.slug === categoryId) return cat;
      const sub = cat.subcategories?.find((s) => s.id === categoryId || s.slug === categoryId);
      if (sub) return sub;
    }
    return undefined;
  }
}

export const productService = new ProductService();

export const getStoreManifest = () => productService.getStoreManifest();
export const getProductsPaginated = (filter?: ProductFilter) => productService.getProductsPaginated(filter);
export const getProducts = (filter?: ProductFilter) => productService.getProducts(filter);
export const getProductById = (id: string) => productService.getProductById(id);
export const getProductBySlug = (slug: string) => productService.getProductBySlug(slug);
export const getFeaturedProducts = () => productService.getFeaturedProducts();
export const getCategories = () => productService.getCategories();
export const getCategoryById = (categoryId: ProductCategory) => productService.getCategoryById(categoryId);

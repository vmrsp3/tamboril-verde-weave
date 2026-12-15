import { Product, ProductFilter, ProductCategory } from '@/types/product';
import { PRODUCTS_DATA, CATEGORIES_DATA, CategoryMetadata } from '@/data/products';

const ENCRIPTA_API_URL = import.meta.env.VITE_ENCRIPTA_API_URL || '';
const USE_MOCK = !ENCRIPTA_API_URL || import.meta.env.VITE_USE_MOCK === 'true';

class ProductService {
  async getProducts(filter?: ProductFilter): Promise<Product[]> {
    if (!USE_MOCK && ENCRIPTA_API_URL) {
      try {
        const response = await fetch(`${ENCRIPTA_API_URL}/api/products`);
        if (response.ok) {
          const data = await response.json();
          return data;
        }
      } catch (err) {
        console.warn('[ProductService] Falha ao conectar na API do Sistema Encripta, usando dados locais.', err);
      }
    }

    // Processamento determinístico local
    let results = [...PRODUCTS_DATA];

    if (filter) {
      if (filter.category && filter.category !== 'todas') {
        results = results.filter((p) => p.category === filter.category);
      }
      if (filter.woodType) {
        results = results.filter((p) => p.woodType.toLowerCase().includes(filter.woodType!.toLowerCase()));
      }
      if (filter.availability) {
        results = results.filter((p) => p.availability === filter.availability);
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
      if (filter.search) {
        const query = filter.search.toLowerCase();
        results = results.filter(
          (p) =>
            p.name.toLowerCase().includes(query) ||
            p.woodType.toLowerCase().includes(query) ||
            p.description.toLowerCase().includes(query)
        );
      }

      if (filter.sortBy) {
        switch (filter.sortBy) {
          case 'price_asc':
            results.sort((a, b) => a.price - b.price);
            break;
          case 'price_desc':
            results.sort((a, b) => b.price - a.price);
            break;
          case 'featured':
            results.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
            break;
          default:
            break;
        }
      }
    }

    return results;
  }

  async getProductById(id: string): Promise<Product | undefined> {
    const products = await this.getProducts();
    return products.find((p) => p.id === id);
  }

  async getProductBySlug(slug: string): Promise<Product | undefined> {
    const products = await this.getProducts();
    return products.find((p) => p.slug === slug);
  }

  async getFeaturedProducts(): Promise<Product[]> {
    const products = await this.getProducts();
    return products.filter((p) => p.isFeatured);
  }

  async getCategories(): Promise<CategoryMetadata[]> {
    return CATEGORIES_DATA;
  }

  async getCategoryById(categoryId: ProductCategory): Promise<CategoryMetadata | undefined> {
    return CATEGORIES_DATA.find((c) => c.id === categoryId);
  }
}

export const productService = new ProductService();

export const getProducts = (filter?: ProductFilter) => productService.getProducts(filter);
export const getProductById = (id: string) => productService.getProductById(id);
export const getProductBySlug = (slug: string) => productService.getProductBySlug(slug);
export const getFeaturedProducts = () => productService.getFeaturedProducts();
export const getCategories = () => productService.getCategories();
export const getCategoryById = (categoryId: ProductCategory) => productService.getCategoryById(categoryId);

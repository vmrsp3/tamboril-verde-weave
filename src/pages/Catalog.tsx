import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Filter, SlidersHorizontal, Search, RotateCcw, ChevronRight, ChevronLeft } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import ProductCard from '@/components/catalog/ProductCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { getProductsPaginated } from '@/services/productService';
import { useCategories } from '@/hooks/useCategories';
import { CATEGORIES } from '@/data/products';
import { Product } from '@/types/product';

export const Catalog = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 24, total: 0, total_pages: 1 });
  const [loading, setLoading] = useState(true);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  const { categories: dynamicCategories, source } = useCategories();
  const categoryList =
    source === 'encripta'
      ? dynamicCategories
      : dynamicCategories.length > 0
        ? dynamicCategories
        : CATEGORIES;

  // Parâmetros extraídos da URL
  const selectedCategory = searchParams.get('categoria') || 'todas';
  const selectedSubcategory = searchParams.get('subcategoria') || 'todas';
  const searchQuery = searchParams.get('busca') || '';
  const selectedWood = searchParams.get('madeira') || 'todas';
  const onlyUnique = searchParams.get('unica') === 'true';
  const onlyInStock = searchParams.get('em_estoque') === 'true';
  const sortBy = searchParams.get('ordem') || 'featured';
  const currentPage = Math.max(1, Number(searchParams.get('pagina')) || 1);

  const activeCategoryData = useMemo(() => {
    return categoryList.find((c) => c.slug === selectedCategory || c.id === selectedCategory);
  }, [categoryList, selectedCategory]);

  const subcategoriesForActive = useMemo(() => {
    return 'subcategories' in (activeCategoryData || {})
      ? ((activeCategoryData as { subcategories?: typeof categoryList }).subcategories ?? [])
      : [];
  }, [activeCategoryData]);

  useEffect(() => {
    setLoading(true);
    getProductsPaginated({
      page: currentPage,
      limit: 24,
      category: selectedCategory,
      subcategory: selectedSubcategory,
      search: searchQuery,
      woodType: selectedWood,
      isUnique: onlyUnique ? true : undefined,
      inStock: onlyInStock ? true : undefined,
      sortBy: sortBy as 'featured' | 'price_asc' | 'price_desc' | 'name' | 'updated_at',
    })
      .then((res) => {
        setProducts(res.items);
        setPagination(res.pagination);
      })
      .catch((err) => console.error('Erro ao buscar produtos:', err))
      .finally(() => setLoading(false));
  }, [
    currentPage,
    selectedCategory,
    selectedSubcategory,
    searchQuery,
    selectedWood,
    onlyUnique,
    onlyInStock,
    sortBy,
  ]);

  const woodTypes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.woodType) set.add(p.woodType);
    });
    return Array.from(set);
  }, [products]);

  const updateFilter = (key: string, value: string | null) => {
    const newParams = new URLSearchParams(searchParams);
    if (!value || value === 'todas' || value === 'false') {
      newParams.delete(key);
    } else {
      newParams.set(key, value);
    }
    if (key === 'categoria') {
      newParams.delete('subcategoria');
    }
    if (key !== 'pagina') {
      newParams.delete('pagina');
    }
    setSearchParams(newParams);
  };

  const clearAllFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  const hasActiveFilters = Boolean(
    (selectedCategory && selectedCategory !== 'todas') ||
      (selectedSubcategory && selectedSubcategory !== 'todas') ||
      searchQuery ||
      (selectedWood && selectedWood !== 'todas') ||
      onlyUnique ||
      onlyInStock ||
      (sortBy && sortBy !== 'featured'),
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 pt-24 pb-20">
        <div className="border-b border-border bg-background py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center space-x-2 text-xs text-muted-foreground mb-3">
              <Link to="/" className="hover:text-tamboril-gold transition-colors">
                Início
              </Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-foreground font-medium">Catálogo de Obras</span>
              {selectedCategory !== 'todas' && (
                <>
                  <ChevronRight className="h-3 w-3" />
                  <span className="text-tamboril-gold font-medium">
                    {activeCategoryData?.name || selectedCategory}
                  </span>
                </>
              )}
            </nav>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span className="text-xs uppercase tracking-widest text-tamboril-gold font-semibold">
                  {activeCategoryData ? activeCategoryData.tagline : 'Linhas de Pequeno & Médio Porte'}
                </span>
                <h1 className="text-3xl sm:text-4xl font-serif font-bold text-foreground mt-1">
                  {activeCategoryData ? activeCategoryData.name : 'Acervo Autoral em Madeira Maciça'}
                </h1>
                <p className="text-sm text-muted-foreground mt-2 max-w-2xl">
                  {activeCategoryData
                    ? activeCategoryData.description
                    : 'Explore peças únicas e decorativas de pequeno a médio porte lapidadas a partir de raízes e madeiras nobres do Cerrado.'}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="lg:hidden flex items-center gap-2 border-border"
                  onClick={() => setIsMobileFilterOpen(!isMobileFilterOpen)}
                >
                  <Filter className="h-4 w-4 text-tamboril-gold" />
                  Filtros
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <aside
              className={`lg:col-span-3 space-y-6 ${
                isMobileFilterOpen ? 'block' : 'hidden lg:block'
              } bg-card p-6 rounded-2xl border border-border/80 shadow-sm`}
            >
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <div className="flex items-center gap-2 font-serif font-bold text-base text-foreground">
                  <SlidersHorizontal className="h-4 w-4 text-tamboril-gold" />
                  Filtros de Curadoria
                </div>
                {hasActiveFilters && (
                  <button
                    onClick={clearAllFilters}
                    className="text-xs text-tamboril-gold hover:underline flex items-center gap-1"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Limpar
                  </button>
                )}
              </div>

              {/* Categorias */}
              <div className="space-y-3">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Categorias
                </label>
                <div className="space-y-1">
                  <button
                    onClick={() => updateFilter('categoria', 'todas')}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-between ${
                      selectedCategory === 'todas'
                        ? 'bg-tamboril-gold/15 text-tamboril-gold font-bold'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    <span>Todas as Categorias</span>
                    <Badge variant="outline" className="text-[10px]">
                      {pagination.total}
                    </Badge>
                  </button>
                  {categoryList.map((cat) => {
                    const isSelected = selectedCategory === cat.slug || selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.slug}
                        onClick={() => updateFilter('categoria', cat.slug)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-between ${
                          isSelected
                            ? 'bg-tamboril-gold/15 text-tamboril-gold font-bold'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`}
                      >
                        <span className="truncate pr-2">{cat.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Subcategorias dinâmicas */}
              {subcategoriesForActive.length > 0 && (
                <div className="space-y-2 pt-4 border-t border-border">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Subcategorias
                  </label>
                  <div className="space-y-1">
                    <button
                      onClick={() => updateFilter('subcategoria', 'todas')}
                      className={`w-full text-left px-3 py-1.5 rounded-lg text-xs ${
                        selectedSubcategory === 'todas'
                          ? 'text-tamboril-gold font-bold'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Todas
                    </button>
                    {subcategoriesForActive.map((sub) => (
                      <button
                        key={sub.slug}
                        onClick={() => updateFilter('subcategoria', sub.slug)}
                        className={`w-full text-left px-3 py-1.5 rounded-lg text-xs ${
                          selectedSubcategory === sub.slug
                            ? 'text-tamboril-gold font-bold'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {sub.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Madeiras / Materiais */}
              {woodTypes.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-border">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Madeira / Linha
                  </label>
                  <div className="space-y-1">
                    <button
                      onClick={() => updateFilter('madeira', 'todas')}
                      className={`w-full text-left px-3 py-1.5 rounded-lg text-xs transition-colors ${
                        selectedWood === 'todas'
                          ? 'text-tamboril-gold font-bold'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Todas as Opções
                    </button>
                    {woodTypes.map((wood) => (
                      <button
                        key={wood}
                        onClick={() => updateFilter('madeira', wood)}
                        className={`w-full text-left px-3 py-1.5 rounded-lg text-xs transition-colors ${
                          selectedWood.toLowerCase() === wood.toLowerCase()
                            ? 'text-tamboril-gold font-bold'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {wood}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Disponibilidade & Exclusividade */}
              <div className="space-y-3 pt-4 border-t border-border">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Disponibilidade & Exclusividade
                </label>
                <div className="flex items-center space-x-2 pt-1">
                  <input
                    type="checkbox"
                    id="only-in-stock"
                    checked={onlyInStock}
                    onChange={(e) => updateFilter('em_estoque', e.target.checked ? 'true' : null)}
                    className="h-4 w-4 rounded border-border text-tamboril-gold focus:ring-tamboril-gold accent-tamboril-gold cursor-pointer"
                  />
                  <label htmlFor="only-in-stock" className="text-xs text-foreground font-medium cursor-pointer">
                    Apenas Disponíveis em Estoque
                  </label>
                </div>
                <div className="flex items-center space-x-2 pt-1">
                  <input
                    type="checkbox"
                    id="only-unique"
                    checked={onlyUnique}
                    onChange={(e) => updateFilter('unica', e.target.checked ? 'true' : null)}
                    className="h-4 w-4 rounded border-border text-tamboril-gold focus:ring-tamboril-gold accent-tamboril-gold cursor-pointer"
                  />
                  <label htmlFor="only-unique" className="text-xs text-foreground font-medium cursor-pointer">
                    Apenas Peças Únicas Numeradas
                  </label>
                </div>
              </div>
            </aside>

            <div className="lg:col-span-9 space-y-6">
              <div className="bg-card p-4 rounded-xl border border-border/80 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="relative w-full sm:w-72">
                  <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    type="text"
                    placeholder="Buscar por peça, SKU ou palavra-chave..."
                    value={searchQuery}
                    onChange={(e) => updateFilter('busca', e.target.value || null)}
                    className="pl-9 text-xs h-10 bg-background border-border/80 focus:border-tamboril-gold"
                  />
                </div>

                <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-4">
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    <strong className="text-foreground">{pagination.total}</strong>{' '}
                    {pagination.total === 1 ? 'peça encontrada' : 'peças encontradas'}
                  </span>

                  <select
                    value={sortBy}
                    onChange={(e) => updateFilter('ordem', e.target.value)}
                    className="text-xs bg-background border border-border/80 rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-tamboril-gold cursor-pointer"
                  >
                    <option value="featured">Destaques do Ateliê</option>
                    <option value="price_asc">Menor Preço</option>
                    <option value="price_desc">Maior Preço</option>
                    <option value="name">Nome (A-Z)</option>
                    <option value="updated_at">Mais Recentes</option>
                  </select>
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="h-96 rounded-2xl bg-card border border-border/80 p-4 animate-pulse space-y-4">
                      <div className="w-full h-48 bg-muted rounded-xl" />
                      <div className="h-4 bg-muted rounded w-2/3" />
                      <div className="h-4 bg-muted rounded w-1/3" />
                      <div className="h-10 bg-muted rounded w-full" />
                    </div>
                  ))}
                </div>
              ) : products.length === 0 ? (
                <div className="text-center py-20 bg-card rounded-2xl border border-dashed border-border/80 p-8 space-y-4">
                  <SlidersHorizontal className="h-10 w-10 text-muted-foreground mx-auto opacity-50" />
                  <h3 className="text-xl font-serif font-bold text-foreground">Nenhuma peça encontrada</h3>
                  <p className="text-sm text-muted-foreground max-w-md mx-auto">
                    Não encontramos nenhuma obra com os filtros selecionados no momento. Tente redefinir os parâmetros de busca.
                  </p>
                  <Button
                    variant="outline"
                    onClick={clearAllFilters}
                    className="border-tamboril-gold text-tamboril-gold hover:bg-tamboril-gold hover:text-tamboril-obsidian font-semibold"
                  >
                    Limpar todos os filtros
                  </Button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {products.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>

                  {pagination.total_pages > 1 && (
                    <div className="flex items-center justify-center gap-3 pt-6">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pagination.page <= 1}
                        onClick={() => updateFilter('pagina', String(pagination.page - 1))}
                        className="border-border/80 text-xs"
                      >
                        <ChevronLeft className="h-4 w-4 mr-1" />
                        Anterior
                      </Button>
                      <span className="text-xs font-mono text-muted-foreground">
                        Página {pagination.page} de {pagination.total_pages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pagination.page >= pagination.total_pages}
                        onClick={() => updateFilter('pagina', String(pagination.page + 1))}
                        className="border-border/80 text-xs"
                      >
                        Próxima
                        <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
      <FloatingWhatsApp />
    </div>
  );
};

export default Catalog;

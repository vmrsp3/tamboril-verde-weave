import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Filter, SlidersHorizontal, Search, RotateCcw, ChevronRight } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import ProductCard from '@/components/catalog/ProductCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { getProducts } from '@/services/productService';
import { Product, ProductCategory } from '@/types/product';
import { CATEGORIES } from '@/data/products';

export const Catalog = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Parâmetros extraídos da URL
  const selectedCategory = (searchParams.get('categoria') as ProductCategory) || 'todas';
  const searchQuery = searchParams.get('busca') || '';
  const selectedWood = searchParams.get('madeira') || 'todas';
  const onlyUnique = searchParams.get('unica') === 'true';
  const sortBy = searchParams.get('ordem') || 'featured';

  const activeCategoryData = useMemo(() => {
    return CATEGORIES.find((c) => c.slug === selectedCategory);
  }, [selectedCategory]);

  // Carregar produtos da base de dados / serviço
  useEffect(() => {
    setLoading(true);
    getProducts()
      .then((data) => setProducts(data))
      .catch((err) => console.error('Erro ao buscar produtos:', err))
      .finally(() => setLoading(false));
  }, []);

  // Extrair espécies de madeira únicas da base de dados para o filtro
  const woodTypes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.woodType) set.add(p.woodType);
    });
    return Array.from(set);
  }, [products]);

  // Atualizar parâmetro na URL
  const updateFilter = (key: string, value: string | null) => {
    const newParams = new URLSearchParams(searchParams);
    if (!value || value === 'todas' || value === 'false') {
      newParams.delete(key);
    } else {
      newParams.set(key, value);
    }
    setSearchParams(newParams);
  };

  const clearAllFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  // Filtragem e ordenação local determinística
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Categoria
    if (selectedCategory && selectedCategory !== 'todas') {
      result = result.filter((p) => p.category === selectedCategory);
    }

    // Busca textual
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.woodType.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.serialNumber && p.serialNumber.toLowerCase().includes(q))
      );
    }

    // Madeira
    if (selectedWood && selectedWood !== 'todas') {
      result = result.filter((p) => p.woodType.toLowerCase() === selectedWood.toLowerCase());
    }

    // Apenas peças únicas
    if (onlyUnique) {
      result = result.filter((p) => p.isUnique);
    }

    // Ordenação
    switch (sortBy) {
      case 'price_asc':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price_desc':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'name':
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'featured':
      default:
        result.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
        break;
    }

    return result;
  }, [products, selectedCategory, searchQuery, selectedWood, onlyUnique, sortBy]);

  const hasActiveFilters = Boolean(
    (selectedCategory && selectedCategory !== 'todas') ||
      searchQuery ||
      (selectedWood && selectedWood !== 'todas') ||
      onlyUnique ||
      (sortBy && sortBy !== 'featured')
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 pt-24 pb-20">
        {/* Breadcrumb Header */}
        <div className="border-b border-border bg-background py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center space-x-2 text-xs text-muted-foreground mb-3">
              <Link to="/" className="hover:text-tamboril-gold transition-colors">Início</Link>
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

        {/* Content Layout */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Sidebar Filters (Desktop) */}
            <aside className={`lg:col-span-3 space-y-6 ${isMobileFilterOpen ? 'block' : 'hidden lg:block'} bg-card p-6 rounded-2xl border border-border/80 shadow-sm`}>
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
                    <Badge variant="outline" className="text-[10px]">{products.length}</Badge>
                  </button>
                  {CATEGORIES.map((cat) => {
                    const count = products.filter((p) => p.category === cat.slug).length;
                    const isSelected = selectedCategory === cat.slug;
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
                        <span>{cat.name}</span>
                        <Badge variant="outline" className="text-[10px]">{count}</Badge>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Madeiras */}
              <div className="space-y-3 pt-4 border-t border-border">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Tipo de Madeira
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
                    Todas as Madeiras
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

              {/* Exclusividade */}
              <div className="space-y-3 pt-4 border-t border-border">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Exclusividade
                </label>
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

            {/* Main Products Grid Column */}
            <div className="lg:col-span-9 space-y-6">
              {/* Search & Sort Bar */}
              <div className="bg-card p-4 rounded-xl border border-border/80 flex flex-col sm:flex-row items-center justify-between gap-4">
                {/* Search Input */}
                <div className="relative w-full sm:w-72">
                  <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    type="text"
                    placeholder="Buscar por peça ou madeira..."
                    value={searchQuery}
                    onChange={(e) => updateFilter('busca', e.target.value || null)}
                    className="pl-9 text-xs h-10 bg-background border-border/80 focus:border-tamboril-gold"
                  />
                </div>

                {/* Right Counts & Sort Select */}
                <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-4">
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    <strong className="text-foreground">{filteredProducts.length}</strong> {filteredProducts.length === 1 ? 'peça encontrada' : 'peças encontradas'}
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
                  </select>
                </div>
              </div>

              {/* Products Rendering */}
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
              ) : filteredProducts.length === 0 ? (
                <div className="text-center py-20 bg-card rounded-2xl border border-dashed border-border/80 p-8 space-y-4">
                  <SlidersHorizontal className="h-10 w-10 text-muted-foreground mx-auto opacity-50" />
                  <h3 className="text-xl font-serif font-bold text-foreground">
                    Nenhuma peça encontrada
                  </h3>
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
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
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

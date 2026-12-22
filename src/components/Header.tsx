import { useState, useRef } from 'react';
import { Menu, X, ShoppingBag, ChevronDown } from 'lucide-react';
import tamborilIcon from '@/assets/tamboril-icon.png';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '@/hooks/useCart';
import { useCategories } from '@/hooks/useCategories';
import { useStoreManifest } from '@/hooks/useStoreManifest';
import CategoriesMegaMenu from '@/components/header/CategoriesMegaMenu';

const SECTION_NAV_ITEMS = [
  { id: 'atelie', label: 'Ateliê' },
  { id: 'processo', label: 'Processo' },
  { id: 'sob-medida', label: 'Sob medida' },
  { id: 'contato', label: 'Contato' },
] as const;

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [isMobileCategoriesOpen, setIsMobileCategoriesOpen] = useState(false);
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverOpenedAtRef = useRef<number>(0);

  const { itemCount: cartItemCount, toggleCart: handleOpenCart } = useCart();
  const { categories, categoryGroups } = useCategories();
  const { manifest } = useStoreManifest();
  const location = useLocation();
  const navigate = useNavigate();

  const showCartControls = manifest.checkout_mode === 'native_checkout';
  const hasCategoriesNav = categoryGroups.length > 0;

  const handleSectionNavigate = (sectionId: string) => {
    setIsCategoriesOpen(false);
    setIsMenuOpen(false);
    if (location.pathname === '/') {
      const target = document.getElementById(sectionId);
      if (target) {
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
        window.history.replaceState(null, '', `/#${sectionId}`);
        return;
      }
    }
    navigate(`/#${sectionId}`);
  };

  const handleMouseEnterCategories = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    if (!isCategoriesOpen) {
      hoverOpenedAtRef.current = Date.now();
    }
    setIsCategoriesOpen(true);
  };

  const handleToggleCategoriesClick = () => {
    if (isCategoriesOpen && Date.now() - hoverOpenedAtRef.current < 350) {
      return;
    }
    setIsCategoriesOpen((prev) => !prev);
  };

  const handleMouseLeaveCategories = () => {
    hoverTimeoutRef.current = setTimeout(() => {
      setIsCategoriesOpen(false);
    }, 250);
  };

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 bg-tamboril-obsidian border-b border-border shadow-sm"
      onMouseLeave={handleMouseLeaveCategories}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-label="Navegação principal">
        <div className="flex justify-between items-center h-20">
          {/* Logo Oficial */}
          <Link
            to="/"
            className="flex items-center space-x-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold rounded-lg"
            onClick={() => {
              setIsCategoriesOpen(false);
              setIsMenuOpen(false);
            }}
          >
            <div className="w-10 h-10 rounded-full border border-tamboril-gold/50 bg-[#252525] overflow-hidden flex items-center justify-center shadow-md group-hover:scale-105 group-hover:border-tamboril-gold transition-all shrink-0">
              <img
                src={tamborilIcon}
                alt="Tamboril"
                width={40}
                height={40}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-bold tracking-tight text-foreground font-serif leading-none">
                Tamboril
              </span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-tamboril-gold/90 mt-1 font-sans font-medium">
                Vida em cada detalhe
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-6">
            <Link
              to="/catalogo"
              onClick={() => setIsCategoriesOpen(false)}
              className={`text-sm font-medium transition-colors duration-200 relative py-2 px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold rounded ${
                location.pathname === '/catalogo' && !location.search
                  ? 'text-tamboril-gold font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Catálogo
              {location.pathname === '/catalogo' && !location.search && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-tamboril-gold rounded-full" />
              )}
            </Link>

            {hasCategoriesNav && (
              <div className="relative" onMouseEnter={handleMouseEnterCategories}>
                <button
                  type="button"
                  data-categories-trigger="true"
                  onClick={handleToggleCategoriesClick}
                  className={`flex items-center gap-1.5 text-sm font-medium transition-colors duration-200 py-2 px-1 relative rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold ${
                    isCategoriesOpen || (location.pathname === '/catalogo' && location.search.includes('categoria'))
                      ? 'text-tamboril-gold font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                  aria-expanded={isCategoriesOpen}
                  aria-haspopup="true"
                >
                  <span>Categorias</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-300 ${
                      isCategoriesOpen ? 'rotate-180 text-tamboril-gold' : ''
                    }`}
                  />
                  {(isCategoriesOpen || (location.pathname === '/catalogo' && location.search.includes('categoria'))) && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-tamboril-gold rounded-full" />
                  )}
                </button>
              </div>
            )}

            {SECTION_NAV_ITEMS.map((item) => {
              const isActive = location.pathname === '/' && location.hash === `#${item.id}`;
              return (
                <a
                  key={item.id}
                  href={`/#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleSectionNavigate(item.id);
                  }}
                  className={`text-sm font-medium transition-colors duration-200 relative py-2 px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold rounded ${
                    isActive
                      ? 'text-tamboril-gold font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-tamboril-gold rounded-full" />
                  )}
                </a>
              );
            })}
          </div>

          {/* Right Actions */}
          <div className="hidden sm:flex items-center space-x-3">
            {showCartControls && (
              <Button
                variant="outline"
                size="icon"
                className="relative border-border hover:border-tamboril-gold hover:text-tamboril-gold text-foreground min-w-11 min-h-11 rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-tamboril-gold"
                onClick={handleOpenCart}
                aria-label="Abrir sacola"
                title="Sacola de compras"
              >
                <ShoppingBag className="h-5 w-5" />
                {cartItemCount > 0 && (
                  <Badge className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center p-0 text-[11px] font-bold bg-tamboril-gold text-tamboril-obsidian border-2 border-background rounded-full">
                    {cartItemCount}
                  </Badge>
                )}
              </Button>
            )}
          </div>

          {/* Mobile Right Controls */}
          <div className="flex sm:hidden items-center space-x-2">
            {showCartControls && (
              <Button
                variant="outline"
                size="icon"
                className="relative border-border min-w-11 min-h-11 rounded-full focus-visible:ring-2 focus-visible:ring-tamboril-gold"
                onClick={handleOpenCart}
                aria-label="Abrir sacola"
              >
                <ShoppingBag className="h-5 w-5" />
                {cartItemCount > 0 && (
                  <Badge className="absolute -top-0.5 -right-0.5 w-4 h-4 flex items-center justify-center p-0 text-[9px] font-bold bg-tamboril-gold text-tamboril-obsidian border border-background rounded-full">
                    {cartItemCount}
                  </Badge>
                )}
              </Button>
            )}

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-foreground min-w-11 min-h-11 focus-visible:ring-2 focus-visible:ring-tamboril-gold"
              aria-label={isMenuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMenuOpen && (
          <div className="lg:hidden bg-tamboril-obsidian border-b border-border shadow-2xl py-6 px-2 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="space-y-1">
              <Link
                to="/"
                className="flex items-center min-h-11 px-3 text-base font-medium text-foreground hover:text-tamboril-gold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold"
                onClick={() => setIsMenuOpen(false)}
              >
                Início
              </Link>

              <Link
                to="/catalogo"
                className="flex items-center min-h-11 px-3 text-base font-medium text-foreground hover:text-tamboril-gold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold"
                onClick={() => setIsMenuOpen(false)}
              >
                Catálogo
              </Link>

              {hasCategoriesNav && (
                <div className="border-y border-border/50 py-2">
                  <button
                    type="button"
                    onClick={() => setIsMobileCategoriesOpen(!isMobileCategoriesOpen)}
                    className="w-full flex items-center justify-between min-h-11 px-3 text-base font-medium text-foreground hover:text-tamboril-gold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold"
                    aria-expanded={isMobileCategoriesOpen}
                  >
                    <span>Categorias ({categories.length})</span>
                    <ChevronDown
                      className={`h-4 w-4 text-tamboril-gold transition-transform duration-300 ${
                        isMobileCategoriesOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isMobileCategoriesOpen && (
                    <div className="pt-2 pb-3 space-y-4 pl-4">
                      {categoryGroups.map((group, idx) => (
                        <div key={idx} className="space-y-1.5">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-tamboril-gold/90">
                            {group.title}
                          </div>
                          <div className="space-y-1 pl-2 border-l border-border/60">
                            {group.categories.map((cat) => (
                              <div key={cat.slug}>
                                <Link
                                  to={`/catalogo?categoria=${cat.slug}`}
                                  onClick={() => {
                                    setIsMobileCategoriesOpen(false);
                                    setIsMenuOpen(false);
                                  }}
                                  className="block py-2 text-xs text-muted-foreground hover:text-tamboril-gold transition-colors"
                                >
                                  {cat.name}
                                </Link>
                                {cat.subcategories?.map((sub) => (
                                  <Link
                                    key={sub.slug}
                                    to={`/catalogo?categoria=${cat.slug}&subcategoria=${sub.slug}`}
                                    onClick={() => {
                                      setIsMobileCategoriesOpen(false);
                                      setIsMenuOpen(false);
                                    }}
                                    className="block py-1.5 pl-3 text-[11px] text-muted-foreground/80 hover:text-tamboril-gold transition-colors"
                                  >
                                    — {sub.name}
                                  </Link>
                                ))}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {SECTION_NAV_ITEMS.filter((i) => i.id !== 'contato').map((item) => (
                <a
                  key={item.id}
                  href={`/#${item.id}`}
                  className="flex items-center min-h-11 px-3 text-base font-medium text-foreground hover:text-tamboril-gold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold"
                  onClick={(e) => {
                    e.preventDefault();
                    handleSectionNavigate(item.id);
                  }}
                >
                  {item.label}
                </a>
              ))}

              <Link
                to="/sobre"
                className="flex items-center min-h-11 px-3 text-base font-medium text-muted-foreground hover:text-tamboril-gold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold"
                onClick={() => setIsMenuOpen(false)}
              >
                Manifesto completo
              </Link>

              <a
                href="/#contato"
                className="flex items-center min-h-11 px-3 text-base font-medium text-foreground hover:text-tamboril-gold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold"
                onClick={(e) => {
                  e.preventDefault();
                  handleSectionNavigate('contato');
                }}
              >
                Contato
              </a>
            </div>
          </div>
        )}
      </nav>

      {hasCategoriesNav && (
        <CategoriesMegaMenu isOpen={isCategoriesOpen} onClose={() => setIsCategoriesOpen(false)} />
      )}
    </header>
  );
};

export default Header;

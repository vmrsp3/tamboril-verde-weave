import { useState, useRef } from 'react';
import { Menu, X, MessageCircle, ShoppingBag, ChevronDown } from 'lucide-react';
import tamborilIcon from '@/assets/tamboril-icon.png';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Link, useLocation } from 'react-router-dom';
import { useCart } from '@/hooks/useCart';
import { useCategories } from '@/hooks/useCategories';
import { useStoreManifest } from '@/hooks/useStoreManifest';
import CategoriesMegaMenu from '@/components/header/CategoriesMegaMenu';

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [isMobileCategoriesOpen, setIsMobileCategoriesOpen] = useState(false);
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { itemCount: cartItemCount, toggleCart: handleOpenCart } = useCart();
  const { categories, categoryGroups } = useCategories();
  const { manifest } = useStoreManifest();
  const location = useLocation();

  const showCartControls = manifest.checkout_mode === 'native_checkout';
  const hasCategoriesNav = categoryGroups.length > 0;

  const handleConcierge = () => {
    const text = encodeURIComponent('Olá! Gostaria de um atendimento personalizado com o concierge da TamborilArt.');
    window.open(`https://api.whatsapp.com/send/?phone=5564984128963&text=${text}&type=phone_number&app_absent=0`, '_blank');
  };

  const handleMouseEnterCategories = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setIsCategoriesOpen(true);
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
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo Oficial */}
          <Link
            to="/"
            className="flex items-center space-x-3 group"
            onClick={() => setIsCategoriesOpen(false)}
          >
            <div className="w-10 h-10 rounded-full border border-tamboril-gold/50 bg-[#252525] overflow-hidden flex items-center justify-center shadow-md group-hover:scale-105 group-hover:border-tamboril-gold transition-all">
              <img
                src={tamborilIcon}
                alt="TamborilArt"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-bold tracking-tight text-foreground font-serif">
                Tamboril<span className="text-tamboril-gold">Art</span>
              </span>
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground -mt-1 font-sans font-medium">
                Alta Marcenaria & Raízes
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-7">
            <Link
              to="/"
              onClick={() => setIsCategoriesOpen(false)}
              className={`text-sm font-medium transition-colors duration-200 relative py-1 ${
                location.pathname === '/' ? 'text-tamboril-gold font-semibold' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Início
              {location.pathname === '/' && (
                <span className="absolute inset-x-0 -bottom-1 h-0.5 bg-tamboril-gold rounded-full" />
              )}
            </Link>

            <Link
              to="/catalogo"
              onClick={() => setIsCategoriesOpen(false)}
              className={`text-sm font-medium transition-colors duration-200 relative py-1 ${
                location.pathname === '/catalogo' && !location.search ? 'text-tamboril-gold font-semibold' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Catálogo de Obras
              {location.pathname === '/catalogo' && !location.search && (
                <span className="absolute inset-x-0 -bottom-1 h-0.5 bg-tamboril-gold rounded-full" />
              )}
            </Link>

            {hasCategoriesNav && (
              <div className="relative" onMouseEnter={handleMouseEnterCategories}>
                <button
                  type="button"
                  data-categories-trigger="true"
                  onClick={() => setIsCategoriesOpen((prev) => !prev)}
                  className={`flex items-center gap-1.5 text-sm font-medium transition-colors duration-200 py-1 ${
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
                    <span className="absolute inset-x-0 -bottom-1 h-0.5 bg-tamboril-gold rounded-full" />
                  )}
                </button>
              </div>
            )}

            <Link
              to="/sobre"
              onClick={() => setIsCategoriesOpen(false)}
              className={`text-sm font-medium transition-colors duration-200 relative py-1 ${
                location.pathname === '/sobre' ? 'text-tamboril-gold font-semibold' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Sobre o Ateliê & Manifesto
              {location.pathname === '/sobre' && (
                <span className="absolute inset-x-0 -bottom-1 h-0.5 bg-tamboril-gold rounded-full" />
              )}
            </Link>

            <a
              href="#contato"
              onClick={() => setIsCategoriesOpen(false)}
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors duration-200 py-1"
            >
              Contato
            </a>
          </div>

          {/* Right Actions: Cart & Concierge Button */}
          <div className="hidden sm:flex items-center space-x-4">
            {showCartControls && (
              <Button
                variant="outline"
                size="icon"
                className="relative border-border hover:border-tamboril-gold hover:text-tamboril-gold text-foreground w-10 h-10 rounded-full transition-colors"
                onClick={handleOpenCart}
                title="Sacola de Compras"
              >
                <ShoppingBag className="h-5 w-5" />
                {cartItemCount > 0 && (
                  <Badge className="absolute -top-1.5 -right-1.5 w-5 h-5 flex items-center justify-center p-0 text-[11px] font-bold bg-tamboril-gold text-tamboril-obsidian border-2 border-background rounded-full">
                    {cartItemCount}
                  </Badge>
                )}
              </Button>
            )}

            <Button
              variant="default"
              className="bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-semibold transition-all duration-300 shadow-sm px-5"
              onClick={handleConcierge}
            >
              <MessageCircle className="h-4 w-4 mr-2" />
              Concierge
            </Button>
          </div>

          {/* Mobile Right Controls */}
          <div className="flex sm:hidden items-center space-x-2">
            {showCartControls && (
              <Button
                variant="outline"
                size="icon"
                className="relative border-border w-9 h-9 rounded-full"
                onClick={handleOpenCart}
              >
                <ShoppingBag className="h-4 w-4" />
                {cartItemCount > 0 && (
                  <Badge className="absolute -top-1 -right-1 w-4 h-4 flex items-center justify-center p-0 text-[9px] font-bold bg-tamboril-gold text-tamboril-obsidian border border-background rounded-full">
                    {cartItemCount}
                  </Badge>
                )}
              </Button>
            )}

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-foreground w-9 h-9"
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMenuOpen && (
          <div className="lg:hidden bg-tamboril-obsidian border-b border-border shadow-2xl py-6 px-4 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="space-y-2">
              <Link
                to="/"
                className="block text-base font-medium text-foreground hover:text-tamboril-gold py-2 transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                Início
              </Link>

              <Link
                to="/catalogo"
                className="block text-base font-medium text-foreground hover:text-tamboril-gold py-2 transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                Catálogo de Obras
              </Link>

              {hasCategoriesNav && (
                <div className="border-y border-border/50 py-2">
                  <button
                    type="button"
                    onClick={() => setIsMobileCategoriesOpen(!isMobileCategoriesOpen)}
                    className="w-full flex items-center justify-between text-base font-medium text-foreground hover:text-tamboril-gold py-2 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <span>Categorias ({categories.length})</span>
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-tamboril-gold transition-transform duration-300 ${
                        isMobileCategoriesOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isMobileCategoriesOpen && (
                    <div className="pt-2 pb-3 space-y-4 pl-2">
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
                                  className="block py-1.5 text-xs text-muted-foreground hover:text-tamboril-gold transition-colors"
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
                                    className="block py-1 pl-3 text-[11px] text-muted-foreground/80 hover:text-tamboril-gold transition-colors"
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

              <Link
                to="/sobre"
                className="block text-base font-medium text-foreground hover:text-tamboril-gold py-2 transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                Sobre o Ateliê & Manifesto
              </Link>

              <a
                href="#contato"
                className="block text-base font-medium text-foreground hover:text-tamboril-gold py-2 transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                Contato
              </a>
            </div>

            <div className="pt-4 border-t border-border space-y-2">
              <Button
                className="w-full bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-semibold"
                onClick={() => {
                  setIsMenuOpen(false);
                  handleConcierge();
                }}
              >
                <MessageCircle className="h-4 w-4 mr-2" />
                Atendimento Concierge VIP
              </Button>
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

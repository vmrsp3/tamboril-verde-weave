import { Instagram, Facebook, MapPin, Phone } from 'lucide-react';
import tamborilIcon from '@/assets/tamboril-icon.png';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CATEGORIES } from '@/data/products';
import { useCategories } from '@/hooks/useCategories';
import { TAMBORIL_CONTACT } from '@/lib/utils';

const FOOTER_LINKS = [
  { id: 'atelie', label: 'Ateliê' },
  { id: 'processo', label: 'Processo' },
  { id: 'sob-medida', label: 'Sob medida' },
  { id: 'contato', label: 'Contato' },
] as const;

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const { categories, source } = useCategories();
  const location = useLocation();
  const navigate = useNavigate();

  const footerCategories =
    source === 'encripta' ? categories : categories.length > 0 ? categories : CATEGORIES;

  const handleSectionLink = (sectionId: string) => {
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

  return (
    <footer
      id="contato"
      className="bg-tamboril-obsidian text-tamboril-cream relative overflow-hidden border-t border-border/40 scroll-mt-20"
    >
      <div className="relative z-10">
        {/* Bloco Contato (4.9) */}
        <div className="border-b border-border/30 bg-card/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="max-w-2xl space-y-2.5">
                <span className="text-[11px] uppercase tracking-[0.26em] text-tamboril-gold font-mono font-medium block">
                  Contato
                </span>
                <h2 className="text-3xl sm:text-4xl font-serif font-medium text-foreground tracking-tight">
                  Fale com o ateliê.
                </h2>
                <p className="text-muted-foreground text-sm sm:text-base font-light leading-relaxed">
                  Para conhecer a coleção, consultar uma peça ou conversar sobre um projeto, chame a Tamboril pelo WhatsApp.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Colunas do Rodapé (4.10) */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
            {/* Marca e redes */}
            <div className="lg:col-span-4 space-y-5">
              <Link to="/" className="inline-flex items-center space-x-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold">
                <div className="w-10 h-10 rounded-full border border-tamboril-gold/50 bg-[#252525] overflow-hidden flex items-center justify-center shadow-md shrink-0">
                  <img
                    src={tamborilIcon}
                    alt="Tamboril"
                    width={40}
                    height={40}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <span className="text-2xl font-serif font-bold text-foreground block leading-none">
                    Tamboril
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.18em] text-tamboril-gold/90 mt-1 block">
                    Vida em cada detalhe
                  </span>
                </div>
              </Link>

              <p className="text-muted-foreground text-sm leading-relaxed font-light max-w-sm">
                Objetos em madeira de desenho orgânico, produzidos em série pequena no ateliê em Iporá, Goiás.
              </p>

              <div className="flex items-center space-x-3">
                <a
                  href={TAMBORIL_CONTACT.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-11 h-11 bg-card border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-tamboril-gold hover:border-tamboril-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold"
                  aria-label="Instagram @tamborilart"
                  title={`Instagram (${TAMBORIL_CONTACT.instagramHandle})`}
                >
                  <Instagram className="h-4 w-4" />
                </a>
                <a
                  href={TAMBORIL_CONTACT.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-11 h-11 bg-card border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-tamboril-gold hover:border-tamboril-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold"
                  aria-label="Facebook Tamboril artesanatos"
                  title={`Facebook (${TAMBORIL_CONTACT.facebookName})`}
                >
                  <Facebook className="h-4 w-4" />
                </a>
                <a
                  href={TAMBORIL_CONTACT.pinterestUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-11 h-11 bg-card border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-tamboril-gold hover:border-tamboril-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold"
                  aria-label="Pinterest da Tamboril"
                  title="Pinterest"
                >
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 0C5.374 0 0 5.374 0 12s5.374 12 12 12 12-5.374 12-12S18.626 0 12 0zm0 19c-.721 0-1.418-.109-2.073-.312.286-.465.713-1.227.87-1.835l.437-1.664c.228.436.895.819 1.604.819 2.111 0 3.633-1.941 3.633-4.354 0-2.312-1.888-4.042-4.316-4.042-3.021 0-4.625 2.003-4.625 4.137 0 .953.555 2.133 1.444 2.509.14.059.216.033.249-.09l.127-.520c.014-.057.007-.112-.034-.168-.091-.123-.148-.282-.148-.456 0-.586.447-1.124 1.172-1.124.678 0 1.022.463 1.022 1.075 0 .693-.313 1.313-.698 1.834-.17.23-.434.416-.793.416-.623 0-1.099-.463-1.099-1.087 0-.859.521-1.614 1.364-1.614.678 0 1.022.463 1.022 1.075 0 .693-.313 1.313-.698 1.834-.17.23-.434.416-.793.416-.623 0-1.099-.463-1.099-1.087 0-.859.521-1.614 1.364-1.614z" />
                  </svg>
                </a>
              </div>
            </div>

            {/* Navegação */}
            <div className="lg:col-span-2 space-y-4">
              <h3 className="text-base font-serif font-medium text-foreground tracking-wide">
                Navegação
              </h3>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link
                    to="/catalogo"
                    className="text-muted-foreground hover:text-tamboril-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold rounded"
                  >
                    Catálogo
                  </Link>
                </li>
                {FOOTER_LINKS.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`/#${item.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        handleSectionLink(item.id);
                      }}
                      className="text-muted-foreground hover:text-tamboril-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold rounded"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
                <li>
                  <Link
                    to="/sobre"
                    className="text-muted-foreground hover:text-tamboril-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold rounded"
                  >
                    Manifesto completo
                  </Link>
                </li>
              </ul>
            </div>

            {/* Categorias */}
            <div className="lg:col-span-3 space-y-4">
              <h3 className="text-base font-serif font-medium text-foreground tracking-wide">
                Categorias
              </h3>
              {footerCategories.length > 0 ? (
                <ul className="space-y-1.5 text-xs">
                  {footerCategories.map((cat) => (
                    <li key={cat.slug}>
                      <Link
                        to={`/catalogo?categoria=${cat.slug}`}
                        className="text-muted-foreground hover:text-tamboril-gold transition-colors inline-block hover:translate-x-0.5 motion-reduce:transform-none transform duration-150"
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <Link
                  to="/catalogo"
                  className="text-xs text-muted-foreground hover:text-tamboril-gold transition-colors inline-block"
                >
                  Ver catálogo
                </Link>
              )}
            </div>

            {/* Ateliê & Contato */}
            <div className="lg:col-span-3 space-y-4">
              <h3 className="text-base font-serif font-medium text-foreground tracking-wide">
                Ateliê &amp; Contato
              </h3>
              <div className="space-y-3 text-sm text-muted-foreground">
                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-tamboril-gold mt-1 shrink-0" />
                  <p className="font-light leading-relaxed">
                    {TAMBORIL_CONTACT.address}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-tamboril-gold shrink-0" />
                  <a
                    href={TAMBORIL_CONTACT.whatsappBase}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-tamboril-gold transition-colors font-mono"
                  >
                    {TAMBORIL_CONTACT.phoneDisplay}
                  </a>
                </div>

                <div className="pt-1 text-xs space-y-1 text-muted-foreground/90">
                  <p>
                    Instagram:{' '}
                    <a
                      href={TAMBORIL_CONTACT.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-tamboril-gold transition-colors"
                    >
                      {TAMBORIL_CONTACT.instagramHandle}
                    </a>
                  </p>
                  <p>
                    Facebook:{' '}
                    <a
                      href={TAMBORIL_CONTACT.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-tamboril-gold transition-colors"
                    >
                      {TAMBORIL_CONTACT.facebookName}
                    </a>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Barra inferior com respiro extra no mobile para o botão flutuante de WhatsApp */}
        <div className="border-t border-border/30 bg-black/40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 sm:pb-6">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-muted-foreground">
              <p>© {currentYear} Tamboril — vida em cada detalhe.</p>
              <div className="flex items-center gap-4">
                <span>Série pequena</span>
                <span aria-hidden="true">·</span>
                <span className="text-tamboril-gold">Iporá, Goiás</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

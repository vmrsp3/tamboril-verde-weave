import { Instagram, Facebook, Mail, MapPin, Phone, ShieldCheck, ArrowRight } from 'lucide-react';
import tamborilIcon from '@/assets/tamboril-icon.png';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Link } from 'react-router-dom';
import { CATEGORIES } from '@/data/products';
import { useCategories } from '@/hooks/useCategories';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const { categories, source } = useCategories();
  const footerCategories =
    source === 'encripta' ? categories : categories.length > 0 ? categories : CATEGORIES;

  return (
    <footer id="contato" className="bg-tamboril-obsidian text-tamboril-cream relative overflow-hidden border-t border-border/30">
      <div className="absolute inset-0 opacity-5 pointer-events-none">
        <svg viewBox="0 0 1200 400" className="w-full h-full">
          <path d="M0,200 Q200,100 400,200 T800,200 Q1000,300 1200,200" stroke="currentColor" strokeWidth="2" fill="none" />
          <path d="M200,200 Q300,150 400,250 Q500,300 600,200" stroke="currentColor" strokeWidth="1" fill="none" />
        </svg>
      </div>

      <div className="relative z-10">
        <div className="border-b border-border/20 bg-tamboril-obsidian/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid lg:grid-cols-2 gap-8 items-center">
              <div>
                <span className="text-xs uppercase tracking-widest text-tamboril-gold font-semibold">
                  Acesso Privilegiado
                </span>
                <h3 className="text-2xl sm:text-3xl font-serif font-bold mt-1 text-white">
                  Clube de Colecionadores TamborilArt
                </h3>
                <p className="text-gray-300 text-sm mt-2 max-w-xl">
                  Seja avisado com exclusividade sobre o lançamento de novas peças únicas numeradas antes da abertura ao público em geral.
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  alert('Obrigado por se inscrever no Clube de Colecionadores!');
                }}
                className="flex flex-col sm:flex-row gap-3"
              >
                <Input
                  type="email"
                  required
                  placeholder="Seu melhor e-mail"
                  className="bg-card/40 border-gray-700 text-white placeholder:text-gray-400 focus:border-tamboril-gold h-12"
                />
                <Button
                  type="submit"
                  className="bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-bold px-8 h-12 shrink-0 transition-colors"
                >
                  Inscrever-se
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </form>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-4 space-y-6">
              <Link to="/" className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full border border-tamboril-gold/50 bg-[#252525] overflow-hidden flex items-center justify-center shadow-md">
                  <img src={tamborilIcon} alt="TamborilArt" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h3 className="text-2xl font-serif font-bold text-white">
                    Tamboril<span className="text-tamboril-gold">Art</span>
                  </h3>
                  <p className="text-[10px] uppercase tracking-widest text-gray-400">Alta Marcenaria & Raízes</p>
                </div>
              </Link>

              <p className="text-gray-300 text-sm leading-relaxed">
                Transformando a resiliência humana e as raízes centenárias do Cerrado em obras atemporais de arte e mobiliário de luxo. Cada peça carrega o compromisso de transformar desafios em algo belo e duradouro.
              </p>

              <div className="flex items-center space-x-3">
                <a
                  href="https://www.instagram.com/tamborilart/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 bg-card/60 border border-gray-700 rounded-full flex items-center justify-center text-gray-300 hover:text-tamboril-gold hover:border-tamboril-gold transition-colors"
                  title="Instagram"
                >
                  <Instagram className="h-4 w-4" />
                </a>
                <a
                  href="https://www.facebook.com/profile.php?id=61572462072037"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 bg-card/60 border border-gray-700 rounded-full flex items-center justify-center text-gray-300 hover:text-tamboril-gold hover:border-tamboril-gold transition-colors"
                  title="Facebook"
                >
                  <Facebook className="h-4 w-4" />
                </a>
                <a
                  href="https://pin.it/MwNSPSWSN"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 bg-card/60 border border-gray-700 rounded-full flex items-center justify-center text-gray-300 hover:text-tamboril-gold hover:border-tamboril-gold transition-colors"
                  title="Pinterest"
                >
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0C5.374 0 0 5.374 0 12s5.374 12 12 12 12-5.374 12-12S18.626 0 12 0zm0 19c-.721 0-1.418-.109-2.073-.312.286-.465.713-1.227.87-1.835l.437-1.664c.228.436.895.819 1.604.819 2.111 0 3.633-1.941 3.633-4.354 0-2.312-1.888-4.042-4.316-4.042-3.021 0-4.625 2.003-4.625 4.137 0 .953.555 2.133 1.444 2.509.14.059.216.033.249-.09l.127-.520c.014-.057.007-.112-.034-.168-.091-.123-.148-.282-.148-.456 0-.586.447-1.124 1.172-1.124.678 0 1.022.463 1.022 1.075 0 .693-.313 1.313-.698 1.834-.17.23-.434.416-.793.416-.623 0-1.099-.463-1.099-1.087 0-.859.521-1.614 1.364-1.614.678 0 1.022.463 1.022 1.075 0 .693-.313 1.313-.698 1.834-.17.23-.434.416-.793.416-.623 0-1.099-.463-1.099-1.087 0-.859.521-1.614 1.364-1.614z" />
                  </svg>
                </a>
              </div>
            </div>

            <div className="lg:col-span-3 space-y-4">
              <h4 className="text-base font-serif font-bold text-white tracking-wide">
                Categorias Oficiais
              </h4>
              {footerCategories.length > 0 ? (
                <ul className="space-y-1.5 text-xs">
                  {footerCategories.map((cat) => (
                    <li key={cat.slug}>
                      <Link
                        to={`/catalogo?categoria=${cat.slug}`}
                        className="text-gray-300 hover:text-tamboril-gold transition-colors inline-block hover:translate-x-0.5 transform duration-150"
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <Link
                  to="/catalogo"
                  className="text-xs text-gray-300 hover:text-tamboril-gold transition-colors inline-block"
                >
                  Consultar Acervo Disponível
                </Link>
              )}
            </div>

            <div className="lg:col-span-2 space-y-4">
              <h4 className="text-base font-serif font-bold text-white tracking-wide">Ateliê</h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link to="/sobre" className="text-gray-300 hover:text-tamboril-gold transition-colors">
                    Sobre o Ateliê
                  </Link>
                </li>
                <li>
                  <Link to="/sobre" className="text-gray-300 hover:text-tamboril-gold transition-colors">
                    Manifesto do Fundador
                  </Link>
                </li>
                <li>
                  <Link to="/catalogo" className="text-gray-300 hover:text-tamboril-gold transition-colors">
                    Acervo Completo
                  </Link>
                </li>
                <li>
                  <span className="text-gray-400 text-xs inline-flex items-center mt-2">
                    <ShieldCheck className="h-3.5 w-3.5 mr-1 text-tamboril-gold" />
                    Certificado de Autenticidade
                  </span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-3 space-y-4">
              <h4 className="text-base font-serif font-bold text-white tracking-wide">
                Atendimento VIP
              </h4>
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-tamboril-gold mt-1 flex-shrink-0" />
                  <div className="text-gray-300">
                    <p className="font-semibold text-white">Ateliê & Marcenaria</p>
                    <p>Iporá — Goiás, Brasil</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-tamboril-gold flex-shrink-0" />
                  <a
                    href="https://api.whatsapp.com/send/?phone=5564984128963"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-300 hover:text-tamboril-gold transition-colors font-mono"
                  >
                    +55 (64) 98412-8963
                  </a>
                </div>

                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-tamboril-gold flex-shrink-0" />
                  <span className="text-gray-300">encripta@encripta.site</span>
                </div>

                <div className="pt-2">
                  <Button
                    variant="outline"
                    className="w-full border-tamboril-gold/50 text-tamboril-gold hover:bg-tamboril-gold hover:text-tamboril-obsidian font-semibold transition-all text-xs"
                    onClick={() => {
                      const text = encodeURIComponent('Olá! Gostaria de conversar com o Concierge da TamborilArt.');
                      window.open(
                        `https://api.whatsapp.com/send/?phone=5564984128963&text=${text}&type=phone_number&app_absent=0`,
                        '_blank',
                      );
                    }}
                  >
                    Falar com Concierge no WhatsApp
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-border/20 bg-black/40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-gray-400">
              <p>© {currentYear} TamborilArt. Todos os direitos reservados. Mobiliário e Arte em Madeira Maciça.</p>

              <div className="flex items-center space-x-6">
                <span>Madeiras Nativas Certificadas</span>
                <span>•</span>
                <span>Envio Especializado com Seguro</span>
                <span>•</span>
                <span className="text-tamboril-gold">Iporá-GO</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

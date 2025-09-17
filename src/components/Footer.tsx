import { Leaf, Instagram, Facebook, Youtube, Mail, MapPin, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-tamboril-earth text-tamboril-cream relative overflow-hidden">
      {/* Organic Roots Background */}
      <div className="absolute inset-0 opacity-10">
        <svg viewBox="0 0 1200 400" className="w-full h-full">
          <path d="M0,200 Q200,100 400,200 T800,200 Q1000,300 1200,200" 
                stroke="currentColor" 
                strokeWidth="2" 
                fill="none" />
          <path d="M200,200 Q300,150 400,250 Q500,300 600,200" 
                stroke="currentColor" 
                strokeWidth="1" 
                fill="none" />
          <path d="M600,200 Q700,100 800,250 Q900,300 1000,150" 
                stroke="currentColor" 
                strokeWidth="1" 
                fill="none" />
        </svg>
      </div>

      <div className="relative z-10">
        {/* Newsletter Section */}
        <div className="border-b border-tamboril-cream/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid lg:grid-cols-2 gap-8 items-center">
              <div>
                <h3 className="text-2xl font-bold mb-2 text-tamboril-cream">
                  Conecte-se com a <span className="text-tamboril-gold">Natureza</span>
                </h3>
                <p className="text-tamboril-cream/80">
                  Receba novidades sobre nossas criações, histórias do Cerrado e dicas de sustentabilidade.
                </p>
              </div>
              <div className="flex gap-3">
                <Input 
                  placeholder="Seu e-mail" 
                  className="bg-tamboril-cream/10 border-tamboril-cream/30 text-tamboril-cream placeholder:text-tamboril-cream/60"
                />
                <Button variant="secondary" className="bg-tamboril-gold text-tamboril-earth hover:bg-tamboril-gold-light px-8">
                  Inscrever
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Main Footer */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid lg:grid-cols-4 gap-12">
            {/* Brand Column */}
            <div className="lg:col-span-1 space-y-6">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-tamboril-gold rounded-full flex items-center justify-center">
                  <Leaf className="h-6 w-6 text-tamboril-earth" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-tamboril-cream">Tamboril</h3>
                  <p className="text-xs text-tamboril-gold">Vida em Cada Detalhe</p>
                </div>
              </div>
              
              <p className="text-tamboril-cream/80 text-sm leading-relaxed">
                Celebramos a natureza através do artesanato sustentável, 
                conectando tradições ancestrais com o futuro do Cerrado.
              </p>

              {/* Social Links */}
              <div className="flex space-x-4">
                {[
                  { icon: Instagram, href: 'https://www.instagram.com/tamborilart/' },
                  { icon: Facebook, href: 'https://www.facebook.com/profile.php?id=61572462072037' },
                ].map((social, index) => {
                  const Icon = social.icon;
                  return (
                    <a 
                      key={index}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-10 h-10 bg-tamboril-cream/10 rounded-full flex items-center justify-center text-tamboril-cream hover:bg-tamboril-gold hover:text-tamboril-earth transition-all duration-300"
                    >
                      <Icon className="h-5 w-5" />
                    </a>
                  );
                })}
                {/* Pinterest */}
                <a 
                  href="https://pin.it/MwNSPSWSN"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 bg-tamboril-cream/10 rounded-full flex items-center justify-center text-tamboril-cream hover:bg-tamboril-gold hover:text-tamboril-earth transition-all duration-300"
                >
                  <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0C5.374 0 0 5.374 0 12s5.374 12 12 12 12-5.374 12-12S18.626 0 12 0zm0 19c-.721 0-1.418-.109-2.073-.312.286-.465.713-1.227.87-1.835l.437-1.664c.228.436.895.819 1.604.819 2.111 0 3.633-1.941 3.633-4.354 0-2.312-1.888-4.042-4.316-4.042-3.021 0-4.625 2.003-4.625 4.137 0 .953.555 2.133 1.444 2.509.14.059.216.033.249-.09l.127-.520c.014-.057.007-.112-.034-.168-.091-.123-.148-.282-.148-.456 0-.586.447-1.124 1.172-1.124.678 0 1.022.463 1.022 1.075 0 .693-.313 1.313-.698 1.834-.17.23-.434.416-.793.416-.623 0-1.099-.463-1.099-1.087 0-.859.521-1.614 1.364-1.614.678 0 1.022.463 1.022 1.075 0 .693-.313 1.313-.698 1.834-.17.23-.434.416-.793.416-.623 0-1.099-.463-1.099-1.087 0-.859.521-1.614 1.364-1.614z"/>
                  </svg>
                </a>
              </div>
            </div>

            {/* Navigation Columns */}
            <div className="lg:col-span-3 grid sm:grid-cols-3 gap-8">
              {/* Produtos */}
              <div>
                <h4 className="font-semibold text-tamboril-cream mb-4">Produtos</h4>
                <ul className="space-y-3 text-sm">
                  {['Aparadores', 'Arandelas', 'Abajour', 'Mesas de Centro', 'Estantes', 'Luminárias'].map((item) => (
                    <li key={item}>
                      <a href="#" className="text-tamboril-cream/70 hover:text-tamboril-gold transition-colors">
                        {item}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Empresa */}
              <div>
                <h4 className="font-semibold text-tamboril-cream mb-4">Tamboril</h4>
                <ul className="space-y-3 text-sm">
                  {['Nossa História', 'Artesãos', 'Sustentabilidade', 'Processo Criativo', 'Impacto Social', 'Transparência'].map((item) => (
                    <li key={item}>
                      <a href="#" className="text-tamboril-cream/70 hover:text-tamboril-gold transition-colors">
                        {item}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Contato */}
              <div>
                <h4 className="font-semibold text-tamboril-cream mb-4">Contato</h4>
                <div className="space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <MapPin className="h-4 w-4 text-tamboril-gold mt-0.5 flex-shrink-0" />
                    <div className="text-tamboril-cream/70">
                      <p>Capital do Oeste Goiano</p>
                      <p>Iporá-GO, Brasil</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-tamboril-gold flex-shrink-0" />
                    <span className="text-tamboril-cream/70">+55 (64)98412-8963</span>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-tamboril-gold flex-shrink-0" />
                    <span className="text-tamboril-cream/70">encripta@encripta.site</span>
                  </div>

                  <Button 
                    variant="outline" 
                    className="mt-4 border-tamboril-gold text-tamboril-gold hover:bg-tamboril-gold hover:text-tamboril-earth"
                    onClick={() => window.location.href = '/verde-feedback'}
                  >
                    Fale com Verde
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-tamboril-cream/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
              <p className="text-tamboril-cream/60 text-sm">
                © {currentYear} Tamboril. Todos os direitos reservados.
              </p>
              
              <div className="flex space-x-6 text-sm">
                <a href="#" className="text-tamboril-cream/60 hover:text-tamboril-gold transition-colors">
                  Política de Privacidade
                </a>
                <a href="#" className="text-tamboril-cream/60 hover:text-tamboril-gold transition-colors">
                  Termos de Uso
                </a>
                <a href="#" className="text-tamboril-cream/60 hover:text-tamboril-gold transition-colors">
                  Sustentabilidade
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
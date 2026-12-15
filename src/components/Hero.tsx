import { ArrowRight, MessageCircle } from 'lucide-react';
import { HeroButton } from '@/components/ui/hero-button';
import { Link } from 'react-router-dom';
import logoImage from '@/assets/logo.jpg';

const Hero = () => {
  const handleConcierge = () => {
    const text = encodeURIComponent('Olá! Gostaria de um atendimento personalizado com o concierge da TamborilArt sobre peças sob medida e acervo exclusivo.');
    window.open(`https://api.whatsapp.com/send/?phone=5564984128963&text=${text}&type=phone_number&app_absent=0`, '_blank');
  };

  return (
    <section id="home" className="relative min-h-[90vh] flex items-center justify-center bg-background border-b border-border/40 pt-28 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Column: Commercial Value & Editorial Positioning */}
          <div className="lg:col-span-7 text-center lg:text-left space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-3 text-[11px] uppercase tracking-[0.28em] text-tamboril-gold font-medium font-mono">
                <span className="w-6 h-px bg-tamboril-gold/60"></span>
                Curadoria de Arte & Raízes Centenárias
              </div>
              
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-medium text-foreground leading-[1.12] tracking-tight">
                Esculturas Vivas & <br />
                <span className="text-tamboril-gold font-serif italic">Mobiliário em Madeira Maciça</span>
              </h1>
              
              <p className="text-base sm:text-lg text-muted-foreground/90 max-w-2xl font-sans font-light leading-relaxed">
                Troncos e raízes centenárias resgatados do Cerrado goiano, esculpidos pelo tempo e pelas mãos do ateliê. Obras únicas numeradas que traduzem a nobreza da matéria-prima bruta em peças de colecionador.
              </p>
            </div>

            {/* Direct Commercial CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start pt-2">
              <HeroButton 
                asChild
                variant="golden" 
                size="lg" 
                className="group bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-semibold tracking-wide text-sm px-8 rounded-lg shadow-sm"
              >
                <Link to="/catalogo">
                  Explorar Acervo
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform ml-2" />
                </Link>
              </HeroButton>
              
              <HeroButton 
                variant="outline" 
                size="lg"
                className="border-border hover:border-tamboril-gold/60 text-foreground font-medium text-sm px-6 rounded-lg bg-card/40 hover:bg-card transition-all"
                onClick={handleConcierge}
              >
                <MessageCircle className="h-4 w-4 mr-2 text-tamboril-gold" />
                Atendimento Concierge
              </HeroButton>
            </div>

            {/* Gallery Provenance Details */}
            <div className="pt-8 border-t border-border/40 flex flex-wrap items-center justify-center lg:justify-start gap-y-2 gap-x-6 text-xs text-muted-foreground/80 font-mono uppercase tracking-wider">
              <span>Madeiras Nobres Certificadas</span>
              <span className="text-tamboril-gold/40">•</span>
              <span>Exemplares Únicos (1 of 1)</span>
              <span className="text-tamboril-gold/40">•</span>
              <span>Engradados Especiais de Obra</span>
            </div>
          </div>

          {/* Right Column: Showcase Studio Frame */}
          <div className="lg:col-span-5 relative flex justify-center lg:justify-end">
            <div className="relative max-w-sm sm:max-w-md w-full">
              {/* Card Container with Museum Aesthetic */}
              <div className="relative bg-card rounded-2xl p-4 sm:p-5 border border-border/80 shadow-xl">
                <div className="overflow-hidden rounded-xl bg-tamboril-obsidian border border-border/40">
                  <img 
                    src={logoImage} 
                    alt="TamborilArt - Arte em Madeira Maciça" 
                    className="w-full h-auto object-cover contrast-105"
                  />
                </div>
                
                {/* Museum Label */}
                <div className="mt-4 pt-3 border-t border-border/40 flex items-center justify-between text-xs font-mono">
                  <div className="space-y-0.5">
                    <span className="text-[10px] uppercase tracking-widest text-muted-foreground block">Ateliê Autoral</span>
                    <span className="font-medium text-foreground tracking-wide">TamborilArt • Iporá — GO</span>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-tamboril-obsidian text-tamboril-gold border border-tamboril-gold/20 text-[11px] tracking-wider uppercase font-medium">
                    Acervo 2026
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
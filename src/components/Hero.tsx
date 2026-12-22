import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HeroButton } from '@/components/ui/hero-button';
import AtelierPhotoStack from '@/components/home/AtelierPhotoStack';

const INFO_STRIP_ITEMS = [
  'Produção em série pequena',
  'Desenho e acabamento no ateliê',
  'Atendimento direto com a Tamboril',
  'Iporá, Goiás',
] as const;

const Hero = () => {
  return (
    <section id="home" className="relative bg-background border-b border-border/40 pt-28 sm:pt-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full pb-16 sm:pb-20">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Coluna Esquerda: Posicionamento v2 */}
          <div className="lg:col-span-7 text-center lg:text-left space-y-7">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-3 text-[11px] uppercase tracking-[0.26em] text-tamboril-gold font-medium font-mono">
                <span className="w-6 h-px bg-tamboril-gold/60" aria-hidden="true" />
                Ateliê Tamboril · Iporá, Goiás
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-medium text-foreground leading-[1.1] tracking-tight">
                A madeira encontra{' '}
                <span className="text-tamboril-gold font-serif italic">sua forma.</span>
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground/95 max-w-2xl mx-auto lg:mx-0 font-sans font-light leading-relaxed">
                Objetos de parede e mesa desenhados a partir de curvas, vazios e contrastes naturais. Produzidos em série pequena no ateliê Tamboril, em Iporá, para compor a casa com presença, função e calma.
              </p>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start pt-1">
              <HeroButton
                asChild
                variant="golden"
                size="lg"
                className="group bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-semibold tracking-wide text-sm px-8 rounded-lg shadow-sm min-h-12 focus-visible:ring-2 focus-visible:ring-tamboril-gold"
              >
                <Link to="/catalogo">
                  Conhecer a coleção
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 motion-reduce:group-hover:translate-x-0 transition-transform ml-2" />
                </Link>
              </HeroButton>
            </div>
          </div>

          {/* Coluna Direita: Pilha interativa de fotos reais do ateliê */}
          <div className="lg:col-span-5 relative flex justify-center lg:justify-end overflow-x-clip">
            <AtelierPhotoStack />
          </div>
        </div>
      </div>

      {/* Faixa de informações (4.3) */}
      <div className="border-t border-border/50 bg-card/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-center lg:text-left">
            {INFO_STRIP_ITEMS.map((item) => (
              <li
                key={item}
                className="flex items-center justify-center lg:justify-start gap-2.5 text-xs font-mono uppercase tracking-[0.14em] text-muted-foreground"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-tamboril-gold shrink-0" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default Hero;

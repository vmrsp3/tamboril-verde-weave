import { Link } from 'react-router-dom';
import { ArrowRight, Quote } from 'lucide-react';
import { Button } from '@/components/ui/button';
import founderPhoto from '@/assets/founder-photo.jpg';

export const FounderManifesto = () => {
  return (
    <section className="py-28 bg-tamboril-obsidian text-white relative overflow-hidden border-b border-border/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Founder Portrait Column - Museum Framing */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative max-w-sm sm:max-w-md w-full">
              <div className="relative rounded-2xl overflow-hidden border border-border/60 bg-tamboril-obsidian shadow-2xl">
                <img
                  src={founderPhoto}
                  alt="Fundador da TamborilArt em seu ateliê"
                  className="w-full h-auto object-cover grayscale contrast-125 brightness-95 hover:grayscale-0 transition-all duration-700"
                  loading="lazy"
                />
                <div className="p-4 bg-card/90 border-t border-border/40 flex items-center justify-between text-xs font-mono">
                  <span className="font-medium text-foreground tracking-wide">Mestre Artesão & Fundador</span>
                  <span className="text-tamboril-gold">Iporá — GO</span>
                </div>
              </div>
            </div>
          </div>

          {/* Text & Manifesto Column */}
          <div className="lg:col-span-7 space-y-8">
            <div className="space-y-3">
              <span className="text-[11px] uppercase tracking-[0.28em] text-tamboril-gold font-mono font-medium block">
                Manifesto de Origem
              </span>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-medium text-white leading-tight tracking-tight">
                Uma Jornada de Resiliência & Autoria
              </h2>
            </div>

            <div className="relative pl-6 border-l-2 border-tamboril-gold/50 space-y-4">
              <Quote className="h-6 w-6 text-tamboril-gold/60 absolute -top-3 -left-3.5 bg-tamboril-obsidian" />
              <p className="text-lg sm:text-xl font-serif italic text-gray-200 leading-relaxed font-normal">
                "A Tamboril não é apenas um ateliê. Ela é a expressão de uma caminhada de luta, de aprendizado e de reverência à terra. Cada peça esculpida carrega esse propósito: devolver dignidade ao que a natureza criou ao longo de séculos."
              </p>
              <p className="text-sm text-gray-400 font-sans font-light leading-relaxed">
                Assim como as raízes esquecidas sob a terra do Cerrado ganham um novo ciclo de nobreza pelas mãos do artesão, acreditamos que a verdadeira beleza reside na singularidade e na preservação da memória viva da madeira.
              </p>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row gap-4">
              <Button
                asChild
                className="bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-semibold px-7 rounded-lg text-xs font-mono uppercase tracking-wider transition-all"
              >
                <Link to="/sobre">
                  Conhecer o Manifesto Completo
                  <ArrowRight className="ml-2 h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button
                variant="outline"
                asChild
                className="border-border text-foreground hover:text-white hover:border-tamboril-gold bg-transparent rounded-lg text-xs font-mono uppercase tracking-wider"
              >
                <Link to="/catalogo">
                  Explorar o Acervo
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FounderManifesto;

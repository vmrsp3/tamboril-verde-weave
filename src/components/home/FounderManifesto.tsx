import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import atelierOverviewPhoto from '@/assets/atelie/03-vista-geral.jpg';

export const FounderManifesto = () => {
  return (
    <section
      id="atelie"
      className="py-20 sm:py-24 bg-tamboril-obsidian text-foreground relative overflow-hidden border-b border-border/40 scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Foto real do ateliê */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative max-w-sm sm:max-w-md w-full">
              <div className="relative rounded-2xl overflow-hidden border border-border/60 bg-card shadow-2xl">
                <img
                  src={atelierOverviewPhoto}
                  alt="Vista geral do ateliê Tamboril com bancadas de trabalho e iluminação pendente em Iporá"
                  width={866}
                  height={1024}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
                <div className="p-4 bg-card/95 border-t border-border/40 flex items-center justify-between text-xs font-mono">
                  <span className="font-medium text-foreground tracking-wide">Ateliê Tamboril</span>
                  <span className="text-tamboril-gold">Iporá — GO</span>
                </div>
              </div>
            </div>
          </div>

          {/* Manifesto curto (4.4) + Sobre o ateliê (4.8) */}
          <div className="lg:col-span-7 space-y-8">
            <div className="space-y-4">
              <span className="text-[11px] uppercase tracking-[0.26em] text-tamboril-gold font-mono font-medium block">
                A Tamboril
              </span>
              <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-serif font-medium text-foreground leading-tight tracking-tight">
                Nem objeto comum. Nem peça distante.
              </h2>

              <div className="space-y-4 text-base text-muted-foreground font-sans font-light leading-relaxed max-w-2xl">
                <p>
                  A Tamboril ocupa o intervalo entre o produto sem identidade e a peça feita apenas para ser admirada. Aqui, a curva desenha, o vazio alivia e a função permanece.
                </p>
                <p>
                  Cada objeto nasce no ateliê, em série pequena, com atenção ao veio, à borda e ao modo como a peça encontra a parede, a mesa e a luz da casa.
                </p>
              </div>

              <div className="pl-5 border-l-2 border-tamboril-gold/60 py-1">
                <p className="text-base sm:text-lg font-serif text-foreground leading-snug">
                  Vida em cada detalhe não é ornamento. É critério de produção.
                </p>
              </div>
            </div>

            {/* Bloco curto Sobre o ateliê (4.8) */}
            <div className="pt-6 border-t border-border/50 space-y-3 max-w-2xl">
              <h3 className="text-xl sm:text-2xl font-serif font-medium text-foreground tracking-tight">
                Um ateliê em Iporá, uma linguagem própria.
              </h3>
              <p className="text-sm sm:text-base text-muted-foreground font-sans font-light leading-relaxed">
                A Tamboril nasce do encontro entre desenho, madeira e metal. No ateliê, objetos de pequeno porte, projetos sob medida, reparos e restaurações compartilham o mesmo critério: forma bem resolvida, matéria respeitada e acabamento feito para durar no uso.
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-4">
              <Button
                asChild
                className="bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-semibold px-7 min-h-11 rounded-lg text-xs font-mono uppercase tracking-wider transition-all focus-visible:ring-2 focus-visible:ring-tamboril-gold"
              >
                <Link to="/sobre">
                  Conheça o manifesto completo
                  <ArrowRight className="ml-2 h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="border-border text-foreground hover:text-tamboril-gold hover:border-tamboril-gold bg-transparent min-h-11 rounded-lg text-xs font-mono uppercase tracking-wider focus-visible:ring-2 focus-visible:ring-tamboril-gold"
              >
                <Link to="/catalogo">Conhecer a coleção</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FounderManifesto;

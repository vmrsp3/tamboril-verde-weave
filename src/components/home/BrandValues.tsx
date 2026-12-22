import { ArrowUpRight } from 'lucide-react';
import { TAMBORIL_CONTACT } from '@/lib/utils';

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Desenho',
    description: 'A curva nasce no papel e encontra proporção.',
  },
  {
    step: '02',
    title: 'Matéria',
    description: 'A madeira é escolhida pelo veio, pela cor e pelo uso.',
  },
  {
    step: '03',
    title: 'Corte e acabamento',
    description: 'Bordas são trabalhadas para a peça ser vista e tocada.',
  },
  {
    step: '04',
    title: 'Composição',
    description: 'A peça encontra parede, mesa, luz e rotina.',
  },
] as const;

const CUSTOM_SERVICES = [
  {
    title: 'Projetar',
    description: 'Estruturas e peças pensadas para o espaço e para o uso.',
  },
  {
    title: 'Reforçar',
    description: 'Soldagem, apoio e recuperação de firmeza.',
  },
  {
    title: 'Restaurar',
    description: 'Cuidado para prolongar a vida de peças de madeira.',
  },
] as const;

export const BrandValues = () => {
  return (
    <>
      {/* Processo (4.6) */}
      <section id="processo" className="py-20 sm:py-24 bg-card/30 border-b border-border/40 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 pb-6 border-b border-border/40 gap-6">
            <div className="max-w-2xl">
              <span className="text-[11px] uppercase tracking-[0.26em] text-tamboril-gold font-mono font-medium block mb-2">
                Processo
              </span>
              <h2 className="text-3xl sm:text-4xl font-serif font-medium text-foreground tracking-tight">
                Do desenho à matéria.
              </h2>
              <p className="text-muted-foreground/95 mt-3 text-sm sm:text-base font-light leading-relaxed">
                Antes de existir na parede, cada peça passa pela escolha da madeira, pelo traço da curva, pelo corte e pelo acabamento das bordas. O processo aparece no Instagram porque faz parte do valor: não é produção anônima, é trabalho de ateliê.
              </p>
            </div>
            <a
              href={TAMBORIL_CONTACT.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center text-xs uppercase tracking-[0.18em] font-mono text-tamboril-gold hover:text-tamboril-gold-light transition-colors group shrink-0 min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold rounded"
            >
              Acompanhar {TAMBORIL_CONTACT.instagramHandle}
              <ArrowUpRight className="ml-1.5 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {PROCESS_STEPS.map((item) => (
              <article
                key={item.step}
                className="flex flex-col justify-between p-6 rounded-xl bg-card border border-border/60 hover:border-tamboril-gold/40 transition-colors duration-300 space-y-5"
              >
                <div className="flex items-center justify-between border-b border-border/40 pb-3">
                  <span className="text-xl font-mono font-semibold text-tamboril-gold">
                    {item.step}
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground/80">
                    Etapa
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-serif font-medium text-foreground leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed font-sans font-light">
                    {item.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Sob medida, reparo e restauração (4.7) */}
      <section id="sob-medida" className="py-20 sm:py-24 bg-background border-b border-border/40 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
            <div className="max-w-2xl space-y-3">
              <span className="text-[11px] uppercase tracking-[0.26em] text-tamboril-gold font-mono font-medium block">
                Sob medida · Madeira e metal
              </span>
              <h2 className="text-3xl sm:text-4xl font-serif font-medium text-foreground tracking-tight">
                Quando a casa pede uma solução própria.
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground font-light leading-relaxed">
                Além da coleção, o ateliê desenvolve projetos sob medida e realiza reparos e restaurações em madeira e metal para Iporá e região. Cada pedido começa por uma conversa, uma medida e uma leitura honesta do que a peça precisa voltar a fazer.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CUSTOM_SERVICES.map((service) => (
              <article
                key={service.title}
                className="p-6 rounded-xl bg-card/70 border border-border/60 space-y-2.5"
              >
                <h3 className="text-xl font-serif font-medium text-foreground">
                  {service.title}
                </h3>
                <p className="text-sm text-muted-foreground font-light leading-relaxed">
                  {service.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};

export default BrandValues;

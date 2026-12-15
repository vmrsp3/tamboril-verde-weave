export const BrandValues = () => {
  const pillars = [
    {
      step: '01',
      title: 'Resgate Telúrico',
      subtitle: 'Bioma Cerrado • Goiás',
      description:
        'Troncos e raízes centenárias naturalmente secas no solo goiano. Nenhuma árvore é abatida; apenas matéria-prima nobre recuperada da terra com reverência biológica.',
    },
    {
      step: '02',
      title: 'Escultura Manual',
      subtitle: 'Mãos & Tempo de Ateliê',
      description:
        'Sem produção em série ou moldes industriais. As curvas, texturas e cicatrizes da madeira conduzem o olhar do artesão para revelar a alma de cada exemplar.',
    },
    {
      step: '03',
      title: 'Certificação Física',
      subtitle: 'Série Única Gravada a Fogo',
      description:
        'Cada criação recebe número de identificação individual e certificado físico de autenticidade assinado à mão pelo mestre artesão.',
    },
    {
      step: '04',
      title: 'Transporte de Obra',
      subtitle: 'Engradados Fechados sob Medida',
      description:
        'Mobiliário pesado e esculturas viajam acondicionados em caixas de madeira estruturada, com apólice de seguro de carga integral para todo o Brasil.',
    },
  ];

  return (
    <section className="py-24 bg-card/30 border-b border-border/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 pb-6 border-b border-border/40">
          <div className="max-w-2xl">
            <span className="text-[11px] uppercase tracking-[0.28em] text-tamboril-gold font-mono font-medium block mb-2">
              Da Origem ao Colecionador
            </span>
            <h2 className="text-3xl sm:text-4xl font-serif font-medium text-foreground tracking-tight">
              O Ciclo de Criação
            </h2>
            <p className="text-muted-foreground/90 mt-3 text-sm sm:text-base font-light leading-relaxed">
              O processo rigoroso e paciente de transformação de raízes centenárias do Cerrado em obras definitivas de alta marcenaria brasileira.
            </p>
          </div>
          <div className="mt-4 md:mt-0 text-[11px] font-mono text-muted-foreground uppercase tracking-widest">
            Ateliê Iporá • Goiás
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          {pillars.map((item, idx) => (
            <div
              key={idx}
              className="flex flex-col justify-between p-6 sm:p-7 rounded-xl bg-card border border-border/60 hover:border-tamboril-gold/40 transition-all duration-500 space-y-6"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-border/40 pb-3">
                  <span className="text-xl font-mono font-semibold text-tamboril-gold">
                    {item.step}
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground/70">
                    Processo
                  </span>
                </div>
                
                <div>
                  <h3 className="text-lg font-serif font-medium text-foreground leading-snug">
                    {item.title}
                  </h3>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-tamboril-gold/80 block mt-1">
                    {item.subtitle}
                  </span>
                </div>

                <p className="text-xs text-muted-foreground/85 leading-relaxed font-sans font-light">
                  {item.description}
                </p>
              </div>

              <div className="pt-2 text-[10px] font-mono uppercase tracking-widest text-muted-foreground/50">
                Pilar de Excelência
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default BrandValues;

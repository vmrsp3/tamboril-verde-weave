import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { CATEGORIES } from '@/data/products';

export const CategoryGrid = () => {
  return (
    <section id="categorias" className="py-24 bg-background border-b border-border/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 pb-6 border-b border-border/40">
          <div className="max-w-2xl">
            <span className="text-[11px] uppercase tracking-[0.28em] text-tamboril-gold font-mono font-medium block mb-2">
              Curadoria & Coleções
            </span>
            <h2 className="text-3xl sm:text-4xl font-serif font-medium text-foreground tracking-tight">
              Categorias do Ateliê
            </h2>
            <p className="text-muted-foreground/90 mt-3 text-sm sm:text-base font-light leading-relaxed">
              Peças autorais esculpidas individualmente a partir de raízes centenárias e madeiras nobres do Cerrado, unindo a força escultórica da natureza à alta marcenaria brasileira.
            </p>
          </div>
          <Link
            to="/catalogo"
            className="mt-6 md:mt-0 inline-flex items-center text-xs uppercase tracking-[0.2em] font-mono text-tamboril-gold hover:text-tamboril-gold-dark transition-colors group"
          >
            Ver Acervo Completo
            <ArrowUpRight className="ml-1.5 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 sm:gap-10">
          {CATEGORIES.map((category) => (
            <Link
              key={category.slug}
              to={`/catalogo?categoria=${category.slug}`}
              className="group flex flex-col bg-card rounded-xl border border-border/60 hover:border-tamboril-gold/50 transition-all duration-500 overflow-hidden"
            >
              {/* Photo Showcase Container without Dark Fades */}
              <div className="relative aspect-[16/11] w-full overflow-hidden bg-tamboril-obsidian">
                <img
                  src={category.image}
                  alt={category.name}
                  className="w-full h-full object-cover grayscale-[20%] group-hover:grayscale-0 group-hover:scale-105 transition-all duration-700"
                  loading="lazy"
                />
                
                {/* Discrete Corner Tag */}
                <div className="absolute top-3 left-3">
                  <span className="px-2.5 py-1 rounded bg-black/70 backdrop-blur-md text-[10px] font-mono uppercase tracking-widest text-tamboril-gold border border-white/10">
                    {category.tagline}
                  </span>
                </div>
              </div>

              {/* Gallery Legend below Image */}
              <div className="p-6 flex flex-col justify-between flex-grow space-y-3 bg-card">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-serif font-medium text-foreground group-hover:text-tamboril-gold transition-colors">
                      {category.name}
                    </h3>
                    <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-tamboril-gold transition-colors shrink-0" />
                  </div>
                  
                  <p className="text-xs text-muted-foreground/80 line-clamp-2 mt-2 font-sans font-light leading-relaxed">
                    {category.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-border/40 flex items-center justify-between text-[11px] font-mono text-muted-foreground">
                  <span className="uppercase tracking-wider">Coleção Oficial</span>
                  <span className="text-tamboril-gold/90 group-hover:underline">Explorar Peças →</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CategoryGrid;

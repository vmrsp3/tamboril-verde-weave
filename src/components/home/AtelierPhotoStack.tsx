import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import foto01Serra from '@/assets/atelie/01-serra-de-bancada.jpg';
import foto02Bancadas from '@/assets/atelie/02-bancadas-com-pendentes.jpg';
import foto03VistaGeral from '@/assets/atelie/03-vista-geral.jpg';
import foto04Entrada from '@/assets/atelie/04-entrada-ao-entardecer.jpg';

interface AtelierPhoto {
  src: string;
  alt: string;
  label: string;
  width: number;
  height: number;
}

const ATELIER_PHOTOS: AtelierPhoto[] = [
  {
    src: foto01Serra,
    alt: 'Serra de bancada e mesas de trabalho no ateliê Tamboril, em Iporá',
    label: 'Serra de bancada',
    width: 817,
    height: 1024,
  },
  {
    src: foto02Bancadas,
    alt: 'Bancadas de madeira iluminadas por três pendentes de corda no ateliê Tamboril',
    label: 'Bancadas com pendentes',
    width: 801,
    height: 1024,
  },
  {
    src: foto03VistaGeral,
    alt: 'Vista geral do espaço de produção do ateliê Tamboril com pendente em tronco natural e bancadas centrais',
    label: 'Vista geral do ateliê',
    width: 866,
    height: 1024,
  },
  {
    src: foto04Entrada,
    alt: 'Entrada do ateliê Tamboril ao entardecer com bancada e banquinho de madeira em primeiro plano',
    label: 'Entrada ao entardecer',
    width: 733,
    height: 1024,
  },
];

const STACK_TRANSFORMS = [
  'rotate-0 translate-x-0 translate-y-0 scale-100 opacity-100 z-30 shadow-2xl',
  'rotate-[2.5deg] translate-x-2.5 translate-y-1.5 scale-[0.97] opacity-90 z-20 shadow-xl',
  '-rotate-[2.5deg] -translate-x-2.5 translate-y-3 scale-[0.94] opacity-75 z-10 shadow-lg',
  'rotate-[1.2deg] translate-x-1 translate-y-4 scale-[0.91] opacity-55 z-0 shadow-md',
] as const;

export const AtelierPhotoStack = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const pointerStartX = useRef<number | null>(null);
  const draggedRef = useRef(false);

  const total = ATELIER_PHOTOS.length;

  const goNext = () => setActiveIndex((prev) => (prev + 1) % total);
  const goPrev = () => setActiveIndex((prev) => (prev - 1 + total) % total);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(total - 1);
    }
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    pointerStartX.current = event.clientX;
    draggedRef.current = false;
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current === null) return;
    const deltaX = event.clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (Math.abs(deltaX) >= 40) {
      draggedRef.current = true;
      if (deltaX < 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  };

  const handleFrontClick = () => {
    if (draggedRef.current) {
      draggedRef.current = false;
      return;
    }
    goNext();
  };

  const currentPhoto = ATELIER_PHOTOS[activeIndex];

  return (
    <div
      className="w-full max-w-[340px] sm:max-w-[390px] mx-auto lg:ml-auto lg:mr-0 select-none"
      role="region"
      aria-roledescription="carrossel"
      aria-label="Fotos do ateliê Tamboril em Iporá"
      onKeyDown={handleKeyDown}
    >
      {/* Pilha de fotografias impressas */}
      <div
        className="relative aspect-[4/5] w-full px-4 sm:px-5 pt-2 pb-6 touch-pan-y"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          pointerStartX.current = null;
        }}
      >
        <div className="relative w-full h-full">
          {ATELIER_PHOTOS.map((photo, index) => {
            const depth = (index - activeIndex + total) % total;
            const isFront = depth === 0;
            const transformClass = STACK_TRANSFORMS[depth] || STACK_TRANSFORMS[STACK_TRANSFORMS.length - 1];

            if (isFront) {
              return (
                <button
                  key={photo.src}
                  type="button"
                  onClick={handleFrontClick}
                  aria-label={`${photo.label} (${index + 1} de ${total}). Toque ou pressione Enter para ver a próxima foto.`}
                  className={`absolute inset-0 w-full h-full rounded-xl bg-tamboril-cream p-2 sm:p-2.5 pb-6 sm:pb-7 border border-tamboril-gold/40 text-left cursor-pointer transition-all duration-500 ease-out motion-reduce:transition-none motion-reduce:rotate-0 motion-reduce:translate-x-0 motion-reduce:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background ${transformClass}`}
                >
                  <div className="relative w-full h-full overflow-hidden rounded-lg bg-tamboril-obsidian">
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      width={photo.width}
                      height={photo.height}
                      loading={index === 0 ? 'eager' : 'lazy'}
                      fetchPriority={index === 0 ? 'high' : 'auto'}
                      decoding={index === 0 ? 'sync' : 'async'}
                      draggable={false}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="sr-only">Avançar para próxima fotografia do ateliê</span>
                </button>
              );
            }

            return (
              <div
                key={photo.src}
                aria-hidden="true"
                className={`absolute inset-0 w-full h-full rounded-xl bg-tamboril-cream/95 p-2 sm:p-2.5 pb-6 sm:pb-7 border border-tamboril-gold/25 pointer-events-none transition-all duration-500 ease-out motion-reduce:transition-none motion-reduce:rotate-0 motion-reduce:translate-x-0 motion-reduce:translate-y-0 ${transformClass}`}
              >
                <div className="relative w-full h-full overflow-hidden rounded-lg bg-tamboril-obsidian">
                  <img
                    src={photo.src}
                    alt=""
                    width={photo.width}
                    height={photo.height}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="w-full h-full object-cover brightness-90"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legenda, controles e contador */}
      <div className="mt-2 rounded-xl bg-card/90 border border-border/80 px-4 py-3.5 space-y-2.5 shadow-lg">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-foreground truncate">
              Conheça o ateliê — Tamboril · Iporá — GO
            </p>
            <p className="text-[11px] text-muted-foreground font-light mt-0.5">
              Toque nas fotos para conhecer o ateliê
            </p>
          </div>

          <span
            aria-live="polite"
            aria-atomic="true"
            className="shrink-0 px-2.5 py-1 rounded bg-tamboril-obsidian text-tamboril-gold border border-tamboril-gold/25 text-[11px] font-mono font-medium"
          >
            {activeIndex + 1} de {total}
          </span>
        </div>

        <div className="pt-2.5 border-t border-border/50 flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground truncate">
            {currentPhoto.label}
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Foto anterior do ateliê"
              className="w-11 h-11 rounded-full border border-border/80 bg-background hover:border-tamboril-gold hover:text-tamboril-gold text-foreground flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Próxima foto do ateliê"
              className="w-11 h-11 rounded-full border border-border/80 bg-background hover:border-tamboril-gold hover:text-tamboril-gold text-foreground flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AtelierPhotoStack;

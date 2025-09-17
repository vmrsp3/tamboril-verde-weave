import { ArrowRight, Sparkles } from 'lucide-react';
import { HeroButton } from '@/components/ui/hero-button';
import logoImage from '@/assets/logo.jpg';

const Hero = () => {
  return (
    <section id="home" className="relative min-h-screen flex items-center justify-center hero-gradient overflow-hidden">
      {/* Floating Elements */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 left-10 w-2 h-2 bg-tamboril-gold rounded-full animate-float-gentle opacity-60"></div>
        <div className="absolute top-40 right-20 w-3 h-3 bg-tamboril-gold-light rounded-full animate-float-gentle opacity-40" style={{ animationDelay: '2s' }}></div>
        <div className="absolute bottom-40 left-20 w-1 h-1 bg-tamboril-gold rounded-full animate-float-gentle opacity-80" style={{ animationDelay: '4s' }}></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div className="text-center lg:text-left space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 bg-tamboril-gold/10 text-tamboril-gold px-4 py-2 rounded-full text-sm font-medium animate-fade-in-up">
                <Sparkles className="h-4 w-4" />
                Um Sonho Nascendo no Cerrado
              </div>
              
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground leading-tight animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                <span className="text-tamboril-gold">Ressignificar</span> o
                <br />
                <span className="relative">
                  Cotidiano
                  <span className="absolute -bottom-2 left-0 w-full h-1 bg-golden-gradient rounded-full opacity-60"></span>
                </span>
              </h1>
              
              <p className="text-lg text-muted-foreground max-w-2xl animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
                Um projeto embrionário que sonha transformar materiais esquecidos em narrativas de conexão com o Cerrado. 
                Aqui nasce a missão de honrar tradições artesanais e revelar a beleza que habita no descartado.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start animate-fade-in-up" style={{ animationDelay: '0.6s' }}>
              <HeroButton 
                variant="golden" 
                size="lg" 
                className="group"
                onClick={() => window.location.href = '/know-mission'}
              >
                Conhecer a Missão
                <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </HeroButton>
              
              <HeroButton 
                variant="outline" 
                size="lg"
                onClick={() => window.location.href = '/discover-cerrado'}
              >
                Descobrir o Cerrado
              </HeroButton>
            </div>

            {/* Timeline Preview */}
            <div className="flex items-center gap-6 text-sm text-muted-foreground animate-fade-in-up" style={{ animationDelay: '0.8s' }}>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-tamboril-gold rounded-full animate-pulse"></div>
                <span>Sonhando Agora</span>
              </div>
              <div className="h-4 w-px bg-border"></div>
              <span>Um futuro sendo desenhado</span>
            </div>
          </div>

          {/* Right Content - Logo Hero */}
          <div className="relative flex justify-center lg:justify-end">
            <div className="relative animate-branch-grow">
              {/* Background Glow */}
              <div className="absolute inset-0 bg-golden-gradient opacity-20 blur-3xl rounded-full scale-150"></div>
              
              {/* Logo Container */}
              <div className="relative bg-card/80 backdrop-blur-sm rounded-3xl p-4 sm:p-6 lg:p-8 shadow-branch border border-border/50">
                <img 
                  src={logoImage} 
                  alt="Tamboril - Vida em Cada Detalhe" 
                  className="w-full max-w-xs sm:max-w-sm lg:max-w-md h-auto object-contain animate-float-gentle"
                />
                
                {/* Decorative Elements */}
                <div className="absolute -top-2 -right-2 sm:-top-4 sm:-right-4 w-6 h-6 sm:w-8 sm:h-8 bg-tamboril-gold/30 rounded-full blur-sm"></div>
                <div className="absolute -bottom-3 -left-3 sm:-bottom-6 sm:-left-6 w-8 h-8 sm:w-12 sm:h-12 bg-tamboril-gold-light/20 rounded-full blur-lg"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Wave */}
      <div className="absolute bottom-0 left-0 right-0">
        <svg viewBox="0 0 1200 120" className="w-full h-20 text-background">
          <path d="M0,60 C300,100 900,20 1200,60 L1200,120 L0,120 Z" fill="currentColor" />
        </svg>
      </div>
    </section>
  );
};

export default Hero;
import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import carcaraImage from '@/assets/caracara-cerrado.jpg';

const Purpose = () => {
  const handleWhatsAppClick = () => {
    window.open('https://api.whatsapp.com/send/?phone=5564984128963&text&type=phone_number&app_absent=0', '_blank');
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <FloatingWhatsApp />
      
      <main className="pt-20">
        {/* Hero Section */}
        <section className="relative py-24 hero-gradient overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              
              {/* Left Content */}
              <div className="space-y-8">
                <div className="space-y-6">
                  <div className="inline-flex items-center gap-2 bg-accent/10 text-accent px-4 py-2 rounded-full text-sm font-medium">
                    Nosso Propósito
                  </div>
                  
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground leading-tight">
                    <span className="text-accent">Movimento</span> que
                    <br />
                    <span className="relative">
                      Transforma
                      <span className="absolute -bottom-2 left-0 w-full h-1 bg-accent-gradient rounded-full opacity-60"></span>
                    </span>
                  </h1>
                  
                  <p className="text-lg text-muted-foreground leading-relaxed">
                    Na Tamboril, nosso propósito vai além de decorar: somos o movimento que transforma e ressignifica. Revelamos a beleza escondida em cada material e em cada história do Cerrado, conectando você a um estilo de vida que celebra a origem, o processo manual e um impacto positivo. Conosco, o consumo se torna um ato de propósito.
                  </p>
                </div>

                {/* WhatsApp CTA */}
                <div className="pt-8">
                  <Button 
                    onClick={handleWhatsAppClick}
                    className="bg-accent hover:bg-accent/90 text-accent-foreground font-medium px-8 py-3 rounded-full group transition-all duration-300"
                  >
                    <MessageCircle className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />
                    Conectar no WhatsApp
                  </Button>
                </div>
              </div>

              {/* Right Content - Image */}
              <div className="relative">
                <div className="relative overflow-hidden rounded-3xl shadow-golden">
                  <img 
                    src={carcaraImage} 
                    alt="Carcará no Cerrado - símbolo da perspicácia e propósito do bioma" 
                    className="w-full h-auto object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                </div>
                
                {/* Decorative Elements */}
                <div className="absolute -top-4 -right-4 w-16 h-16 bg-accent/20 rounded-full blur-xl"></div>
                <div className="absolute -bottom-6 -left-6 w-20 h-20 bg-accent/30 rounded-full blur-2xl"></div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Purpose;
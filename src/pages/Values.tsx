import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import wolfImage from '@/assets/maned-wolf-cerrado.jpg';

const Values = () => {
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
                  <div className="inline-flex items-center gap-2 bg-tamboril-earth/10 text-tamboril-earth px-4 py-2 rounded-full text-sm font-medium">
                    Nossos Valores
                  </div>
                  
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground leading-tight">
                    <span className="text-tamboril-earth">Pilares</span>
                    <br />
                    <span className="relative">
                      Inabaláveis
                      <span className="absolute -bottom-2 left-0 w-full h-1 bg-earth-gradient rounded-full opacity-60"></span>
                    </span>
                  </h1>
                  
                  <p className="text-lg text-muted-foreground leading-relaxed">
                    Na Tamboril, somos guiados por pilares inabaláveis. A Artesania Autêntica é nossa alma, o Cerrado, nossa inspiração. Vivemos a Sustentabilidade Genuína e construímos um Impacto Transparente. Cada peça que criamos pulsa com nossa Consciência e Propósito, convidando você a se conectar com valores que transformam.
                  </p>
                </div>

                {/* WhatsApp CTA */}
                <div className="pt-8">
                  <Button 
                    onClick={handleWhatsAppClick}
                    className="bg-tamboril-earth hover:bg-tamboril-earth/90 text-background font-medium px-8 py-3 rounded-full group transition-all duration-300"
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
                    src={wolfImage} 
                    alt="Lobo guará no Cerrado - símbolo da elegância e sabedoria do bioma" 
                    className="w-full h-auto object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                </div>
                
                {/* Decorative Elements */}
                <div className="absolute -top-4 -right-4 w-16 h-16 bg-tamboril-earth/20 rounded-full blur-xl"></div>
                <div className="absolute -bottom-6 -left-6 w-20 h-20 bg-tamboril-earth/30 rounded-full blur-2xl"></div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Values;
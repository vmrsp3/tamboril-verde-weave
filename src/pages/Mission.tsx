import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import treeImage from '@/assets/tree-cerrado.jpg';

const Mission = () => {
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
                  <div className="inline-flex items-center gap-2 bg-tamboril-sage/10 text-tamboril-sage px-4 py-2 rounded-full text-sm font-medium">
                    Nossa Missão
                  </div>
                  
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground leading-tight">
                    <span className="text-tamboril-sage">Transformar</span> a
                    <br />
                    <span className="relative">
                      Riqueza
                      <span className="absolute -bottom-2 left-0 w-full h-1 bg-sage-gradient rounded-full opacity-60"></span>
                    </span>
                  </h1>
                  
                  <p className="text-lg text-muted-foreground leading-relaxed">
                    Nossa missão é simples e profunda: transformar a riqueza do Cerrado e materiais em arte que transcende. Criamos peças artesanais que não só decoram, mas contam histórias de impacto socioambiental, honram tradições e levam um pedaço autêntico de propósito para o seu lar. É a sua casa conectada com a alma do Brasil.
                  </p>
                </div>

                {/* WhatsApp CTA */}
                <div className="pt-8">
                  <Button 
                    onClick={handleWhatsAppClick}
                    className="bg-tamboril-sage hover:bg-tamboril-sage/90 text-background font-medium px-8 py-3 rounded-full group transition-all duration-300"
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
                    src={treeImage} 
                    alt="Árvore majestosa do Cerrado - símbolo da força e resistência do bioma" 
                    className="w-full h-auto object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                </div>
                
                {/* Decorative Elements */}
                <div className="absolute -top-4 -right-4 w-16 h-16 bg-tamboril-sage/20 rounded-full blur-xl"></div>
                <div className="absolute -bottom-6 -left-6 w-20 h-20 bg-tamboril-sage/30 rounded-full blur-2xl"></div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Mission;
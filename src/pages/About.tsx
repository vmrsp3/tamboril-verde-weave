import { ShieldCheck, Award, TreePine, Sparkles, ArrowRight, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import founderPhoto from '@/assets/founder-photo.jpg';
import { useNavigate } from 'react-router-dom';

const About = () => {
  const navigate = useNavigate();

  const handleWhatsAppConcierge = () => {
    const text = encodeURIComponent('Olá! Li o manifesto da TamborilArt e gostaria de conversar com o fundador sobre uma peça exclusiva.');
    window.open(`https://api.whatsapp.com/send/?phone=5564984128963&text=${text}&type=phone_number&app_absent=0`, '_blank');
  };

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-tamboril-gold/30">
      <Header />
      <FloatingWhatsApp />

      <main className="pt-24 pb-20">
        {/* Hero Section */}
        <section className="relative py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
          <Badge variant="outline" className="mb-4 border-tamboril-gold/40 text-tamboril-gold bg-tamboril-gold/10 px-4 py-1.5 text-xs uppercase tracking-widest font-semibold">
            Origem, Arte & Filosofia
          </Badge>
          
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground max-w-4xl mx-auto leading-tight">
            A Alma da <span className="text-tamboril-gold">TamborilArt</span>
          </h1>
          
          <p className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Mobiliário de luxo autoral e arte escultural que resgatam as raízes do Cerrado brasileiro, transformando superação e matéria-prima nobre em peças atemporais de colecionador.
          </p>
        </section>

        {/* Founder Manifesto Section - Chiaroscuro Luxe */}
        <section className="relative px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto my-12">
          <div className="relative rounded-3xl bg-tamboril-obsidian text-tamboril-cream border border-tamboril-gold/30 shadow-2xl overflow-hidden p-8 sm:p-12 lg:p-16">
            {/* Ambient Warm Golden Glow */}
            <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 bg-tamboril-gold/15 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 bg-tamboril-earth/40 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 grid lg:grid-cols-12 gap-12 items-center">
              {/* Founder Portrait (Chiaroscuro) */}
              <div className="lg:col-span-5 flex flex-col items-center">
                <div className="relative group">
                  <div className="absolute -inset-1.5 bg-gradient-to-r from-tamboril-gold to-tamboril-amber rounded-2xl blur opacity-30 group-hover:opacity-60 transition duration-700" />
                  <div className="relative w-64 h-64 sm:w-80 sm:h-80 rounded-2xl overflow-hidden border border-tamboril-gold/40 shadow-2xl bg-black">
                    <img 
                      src={founderPhoto} 
                      alt="Vinicius Mendes Ribeiro - Fundador da TamborilArt" 
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                </div>

                <div className="mt-6 text-center">
                  <h3 className="text-xl font-bold text-tamboril-cream tracking-wide">Vinicius Mendes Ribeiro</h3>
                  <p className="text-sm text-tamboril-gold font-medium uppercase tracking-wider mt-1">Fundador & Curador Artístico</p>
                  <p className="text-xs text-tamboril-cream/60 mt-0.5">Iporá — Oeste Goiano, Brasil</p>
                </div>
              </div>

              {/* Manifesto Content */}
              <div className="lg:col-span-7 space-y-6 text-tamboril-cream/90 leading-relaxed font-light">
                <div className="inline-flex items-center gap-2 text-tamboril-gold text-xs font-semibold uppercase tracking-widest">
                  <Sparkles className="h-4 w-4" />
                  Manifesto do Fundador
                </div>

                <h2 className="text-2xl sm:text-3xl font-serif italic text-tamboril-cream font-normal">
                  &ldquo;Uma Jornada de Superação e Propósito&rdquo;
                </h2>

                <p className="text-base sm:text-lg italic text-tamboril-cream/80 border-l-2 border-tamboril-gold/50 pl-4 py-1">
                  Nem sempre eu soube exatamente para onde estava indo. A vida me colocou em situações difíceis, e muitas vezes, as minhas próprias escolhas tornaram o caminho ainda mais árduo.
                </p>

                <p className="text-sm sm:text-base">
                  Já carreguei dores que pareciam impossíveis de superar. Já me senti perdido, preso a um passado que não podia mudar. Mas, em meio a tudo isso, aprendi que a transformação começa quando a gente escolhe seguir em frente — mesmo sem ter todas as respostas.
                </p>

                <p className="text-sm sm:text-base font-normal text-tamboril-gold">
                  A Tamboril nasce desse processo. Ela não é apenas um projeto ou uma empresa. Ela é o reflexo de uma caminhada de luta, de aprendizado e de resiliência.
                </p>

                <p className="text-sm sm:text-base">
                  E se tem algo que eu aprendi ao longo do tempo, é que cada um de nós carrega dentro de si a capacidade de recomeçar. De dar um novo significado à própria história.
                </p>

                <div className="pt-2 bg-white/5 p-4 rounded-xl border border-white/10">
                  <p className="text-sm sm:text-base text-tamboril-cream font-medium">
                    &ldquo;Se você chegou até aqui, quero te convidar a conhecer não apenas a Tamboril, mas também a essência por trás dela. Porque cada peça que criamos carrega um pouco desse propósito: <strong>transformar desafios em algo belo e duradouro.</strong>&rdquo;
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pillars of Craftsmanship */}
        <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground">
              A Nobreza da Matéria-Prima & O Processo Criativo
            </h2>
            <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
              Como raízes descartadas e madeiras nativas adormecidas no Cerrado ganham uma segunda vida nas mãos de mestres artesãos.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card className="border border-border/60 bg-card/60 backdrop-blur shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-8 space-y-4">
                <div className="w-12 h-12 rounded-xl bg-tamboril-gold/15 text-tamboril-gold flex items-center justify-center">
                  <TreePine className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-foreground">Resgate Ecológico</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Não desmatamos. Nossas peças nascem de raízes centenárias caídas, troncos resgatados de áreas de manejo sustentável e madeiras nobres raras do bioma Cerrado, com plena rastreabilidade.
                </p>
              </CardContent>
            </Card>

            <Card className="border border-border/60 bg-card/60 backdrop-blur shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-8 space-y-4">
                <div className="w-12 h-12 rounded-xl bg-tamboril-sage/20 text-tamboril-sage flex items-center justify-center">
                  <Award className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-foreground">Alta Marcenaria Autoral</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Meses de secagem natural, estabilização dos veios e cura. O acabamento é executado com óleos naturais atóxicos e resinas de alta pureza que preservam o toque acetinado e o perfume da madeira.
                </p>
              </CardContent>
            </Card>

            <Card className="border border-border/60 bg-card/60 backdrop-blur shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-8 space-y-4">
                <div className="w-12 h-12 rounded-xl bg-tamboril-earth/20 text-tamboril-earth flex items-center justify-center">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-foreground">Certificado & Peça Única</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  A natureza não se repete. Cada aparador, mesa ou escultura recebe número de registro individual, datação, identificação botânica da madeira e certificado de autenticidade vitalício.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Commercial CTA Section */}
        <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center">
          <div className="bg-gradient-to-b from-card to-background border border-border/80 rounded-3xl p-8 sm:p-14 shadow-lg space-y-6">
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground">
              Leve uma Obra com Alma para o Seu Espaço
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-base sm:text-lg">
              Explore o catálogo de criações disponíveis a pronta entrega ou solicite uma consultoria direta com nosso ateliê para peças personalizadas sob medida.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <Button 
                size="lg" 
                className="bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-semibold px-8 py-6 rounded-full group"
                onClick={() => navigate('/')}
              >
                Explorar Acervo da Loja
                <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                className="border-tamboril-earth/30 hover:border-tamboril-gold text-foreground px-8 py-6 rounded-full"
                onClick={handleWhatsAppConcierge}
              >
                <MessageCircle className="h-4 w-4 mr-2 text-green-600" />
                Falar com o Concierge
              </Button>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default About;

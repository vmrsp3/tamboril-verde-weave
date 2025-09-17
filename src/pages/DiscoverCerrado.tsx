import { ArrowLeft, Leaf, TreePine, Droplets, Pill } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

const DiscoverCerrado = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-b from-tamboril-cream to-tamboril-gold/10">
      {/* Header */}
      <header className="bg-tamboril-earth/95 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Button 
            variant="ghost" 
            onClick={() => navigate('/')}
            className="text-tamboril-cream hover:text-tamboril-gold"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar ao Início
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-tamboril-gold/20 via-tamboril-cream to-tamboril-gold/10" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h1 className="text-4xl md:text-6xl font-bold text-tamboril-earth mb-6">
              O <span className="text-tamboril-gold">Cerrado</span> Brasileiro
            </h1>
            <p className="text-xl text-tamboril-earth/80 max-w-3xl mx-auto">
              Descubra a riqueza do bioma que inspira nossa jornada de transformação
            </p>
          </div>
        </div>
      </section>

      {/* Content Sections */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center mb-20">
            <div className="space-y-6">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 bg-tamboril-gold rounded-full flex items-center justify-center">
                  <TreePine className="h-6 w-6 text-tamboril-earth" />
                </div>
                <h2 className="text-3xl font-bold text-tamboril-earth">Grandeza Territorial</h2>
              </div>
              <p className="text-lg text-tamboril-earth/80 leading-relaxed">
                O Cerrado ocupa aproximadamente <strong>24% do território brasileiro</strong>, 
                abrangendo mais de 2 milhões de km². É o segundo maior bioma do país, 
                estendendo-se por 12 estados e o Distrito Federal, formando um mosaico 
                de paisagens que vão desde campos limpos até florestas densas.
              </p>
              <p className="text-lg text-tamboril-earth/80 leading-relaxed">
                Esta vastidão territorial faz do Cerrado uma das últimas fronteiras 
                de biodiversidade do planeta, conectando diferentes biomas e servindo 
                como berço das águas brasileiras.
              </p>
            </div>
            <div className="relative">
              <div className="w-full h-80 bg-gradient-to-br from-tamboril-gold/30 to-tamboril-earth/20 rounded-2xl flex items-center justify-center">
                <div className="text-center p-8">
                  <TreePine className="h-20 w-20 text-tamboril-gold mx-auto mb-4" />
                  <p className="text-tamboril-earth font-semibold">24% do Brasil</p>
                  <p className="text-tamboril-earth/60">2+ milhões de km²</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-16 items-center mb-20">
            <div className="relative order-2 lg:order-1">
              <div className="w-full h-80 bg-gradient-to-br from-tamboril-gold/30 to-tamboril-earth/20 rounded-2xl flex items-center justify-center">
                <div className="text-center p-8">
                  <Leaf className="h-20 w-20 text-tamboril-gold mx-auto mb-4" />
                  <p className="text-tamboril-earth font-semibold">12.000+ espécies</p>
                  <p className="text-tamboril-earth/60">Plantas vasculares</p>
                </div>
              </div>
            </div>
            <div className="space-y-6 order-1 lg:order-2">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 bg-tamboril-gold rounded-full flex items-center justify-center">
                  <Leaf className="h-6 w-6 text-tamboril-earth" />
                </div>
                <h2 className="text-3xl font-bold text-tamboril-earth">Biodiversidade Única</h2>
              </div>
              <p className="text-lg text-tamboril-earth/80 leading-relaxed">
                O Cerrado abriga mais de <strong>12.000 espécies de plantas vasculares</strong>, 
                das quais aproximadamente 40% são endêmicas, ou seja, não existem em 
                nenhum outro lugar do mundo. Esta riqueza vegetal inclui árvores com 
                troncos retorcidos, adaptadas ao fogo e às estações secas prolongadas.
              </p>
              <p className="text-lg text-tamboril-earth/80 leading-relaxed">
                Na fauna, encontramos mais de <strong>2.800 espécies de vertebrados</strong>, 
                incluindo 251 espécies de mamíferos, 856 de aves, 262 de répteis e 
                204 de anfíbios. Muitas dessas espécies são exclusivas do bioma, 
                como o lobo-guará e a ema.
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-16 items-center mb-20">
            <div className="space-y-6">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 bg-tamboril-gold rounded-full flex items-center justify-center">
                  <Pill className="h-6 w-6 text-tamboril-earth" />
                </div>
                <h2 className="text-3xl font-bold text-tamboril-earth">Farmácia Natural</h2>
              </div>
              <p className="text-lg text-tamboril-earth/80 leading-relaxed">
                O Cerrado é reconhecido como uma das maiores <strong>farmácias naturais 
                do mundo</strong>. Suas plantas possuem princípios ativos únicos, 
                desenvolvidos ao longo de milhões de anos de adaptação às condições 
                específicas do bioma.
              </p>
              <p className="text-lg text-tamboril-earth/80 leading-relaxed">
                Estudos indicam que mais de <strong>1.500 espécies</strong> possuem 
                propriedades medicinais conhecidas pelas comunidades tradicionais. 
                Plantas como pequi, buriti, copaíba e barbatimão são verdadeiros 
                tesouros terapêuticos ainda pouco explorados pela ciência moderna.
              </p>
            </div>
            <div className="relative">
              <div className="w-full h-80 bg-gradient-to-br from-tamboril-gold/30 to-tamboril-earth/20 rounded-2xl flex items-center justify-center">
                <div className="text-center p-8">
                  <Pill className="h-20 w-20 text-tamboril-gold mx-auto mb-4" />
                  <p className="text-tamboril-earth font-semibold">1.500+ espécies</p>
                  <p className="text-tamboril-earth/60">Propriedades medicinais</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="relative order-2 lg:order-1">
              <div className="w-full h-80 bg-gradient-to-br from-tamboril-gold/30 to-tamboril-earth/20 rounded-2xl flex items-center justify-center">
                <div className="text-center p-8">
                  <Droplets className="h-20 w-20 text-tamboril-gold mx-auto mb-4" />
                  <p className="text-tamboril-earth font-semibold">Berço das Águas</p>
                  <p className="text-tamboril-earth/60">3 grandes aquíferos</p>
                </div>
              </div>
            </div>
            <div className="space-y-6 order-1 lg:order-2">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 bg-tamboril-gold rounded-full flex items-center justify-center">
                  <Droplets className="h-6 w-6 text-tamboril-earth" />
                </div>
                <h2 className="text-3xl font-bold text-tamboril-earth">Reservas de Água</h2>
              </div>
              <p className="text-lg text-tamboril-earth/80 leading-relaxed">
                O Cerrado é conhecido como o <strong>"Berço das Águas do Brasil"</strong>, 
                abrigando nascentes de três das principais bacias hidrográficas 
                sul-americanas: Amazônica, do São Francisco e do Prata. 
                Aproximadamente <strong>78% do seu território</strong> encontra-se 
                sobre importantes aquíferos subterrâneos.
              </p>
              <p className="text-lg text-tamboril-earth/80 leading-relaxed">
                O Aquífero Guarani, um dos maiores reservatórios de água doce 
                subterrânea do mundo, tem grande parte de sua área localizada 
                sob o Cerrado. Esta riqueza hídrica sustenta não apenas o bioma, 
                mas também grande parte da produção agrícola brasileira.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-20 bg-tamboril-earth text-tamboril-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Cada Peça Tamboril Carrega Esta Riqueza
          </h2>
          <p className="text-xl text-tamboril-cream/80 mb-8 max-w-3xl mx-auto">
            Quando transformamos materiais do Cerrado em arte, honramos milhões 
            de anos de evolução e a sabedoria ancestral de quem protege este bioma.
          </p>
          <Button 
            onClick={() => navigate('/')}
            className="bg-tamboril-gold text-tamboril-earth hover:bg-tamboril-gold-light px-8 py-3 text-lg"
          >
            Voltar à Jornada Tamboril
          </Button>
        </div>
      </section>
    </div>
  );
};

export default DiscoverCerrado;
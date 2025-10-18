import { ArrowLeft, Heart, Sprout, Compass, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import founderPhoto from '@/assets/founder-photo.jpg';

const KnowMission = () => {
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
            <div className="flex items-center justify-center space-x-3 mb-6">
              <div className="w-16 h-16 bg-tamboril-gold rounded-full flex items-center justify-center">
                <Heart className="h-8 w-8 text-tamboril-earth" />
              </div>
            </div>
            <h1 className="text-4xl md:text-6xl font-bold text-tamboril-earth mb-6">
              Nossa <span className="text-tamboril-gold">Missão</span>
            </h1>
            <p className="text-xl text-tamboril-earth/80 max-w-3xl mx-auto">
              A história por trás da transformação
            </p>
          </div>
        </div>
      </section>

      {/* Cerrado Background Images */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            <div className="h-48 bg-gradient-to-br from-tamboril-gold/30 to-tamboril-earth/20 rounded-xl flex items-center justify-center">
              <div className="text-center">
                <Sprout className="h-12 w-12 text-tamboril-gold mx-auto mb-2" />
                <p className="text-tamboril-earth/60 text-sm">Cerrado Nativo</p>
              </div>
            </div>
            <div className="h-48 bg-gradient-to-br from-tamboril-earth/20 to-tamboril-gold/30 rounded-xl flex items-center justify-center">
              <div className="text-center">
                <Compass className="h-12 w-12 text-tamboril-gold mx-auto mb-2" />
                <p className="text-tamboril-earth/60 text-sm">Jornada Interior</p>
              </div>
            </div>
            <div className="h-48 bg-gradient-to-br from-tamboril-gold/40 to-tamboril-earth/10 rounded-xl flex items-center justify-center">
              <div className="text-center">
                <Heart className="h-12 w-12 text-tamboril-gold mx-auto mb-2" />
                <p className="text-tamboril-earth/60 text-sm">Transformação</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission Content */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white/60 backdrop-blur-sm rounded-3xl p-8 md:p-12 shadow-xl">
            <h2 className="text-3xl md:text-4xl font-bold text-tamboril-earth text-center mb-8">
              "Uma Jornada de Superação e Propósito"
            </h2>
            
            <div className="prose prose-lg max-w-none text-tamboril-earth/90 space-y-6">
              <p className="text-lg leading-relaxed">
                Nem sempre eu soube exatamente para onde estava indo. A vida me colocou em situações difíceis, e muitas vezes, as minhas próprias escolhas tornaram o caminho ainda mais árduo.
              </p>
              
              <p className="text-lg leading-relaxed">
                Já carreguei dores que pareciam impossíveis de superar. Já me senti perdido, preso a um passado que não podia mudar. Mas, em meio a tudo isso, aprendi que a transformação começa quando a gente escolhe seguir em frente—mesmo sem ter todas as respostas.
              </p>
              
              <p className="text-lg leading-relaxed font-semibold text-tamboril-earth">
                A Tamboril nasce desse processo. Ela não é apenas um projeto ou uma empresa. Ela é o reflexo de uma caminhada de luta, de aprendizado e de resiliência.
              </p>
              
              <p className="text-lg leading-relaxed">
                E se tem algo que eu aprendi ao longo do tempo, é que cada um de nós carrega dentro de si a capacidade de recomeçar. De dar um novo significado à própria história.
              </p>
              
              <p className="text-lg leading-relaxed">
                Se você chegou até aqui, quero te convidar a conhecer não apenas a Tamboril, mas também a essência por trás dela. Porque cada peça que criamos carrega um pouco desse propósito: transformar desafios em algo belo e duradouro.
              </p>
              
              <p className="text-lg leading-relaxed">
                Para fortalecer essa conexão, estou criando grupos no WhatsApp e no Instagram, onde compartilharei mais sobre essa jornada, novidades e tudo o que está por vir. Vou adicionar todos os meus contatos nesses grupos e, caso você não queira participar, fique à vontade para sair a qualquer momento, sem qualquer problema.
              </p>
              
              <p className="text-xl leading-relaxed font-bold text-tamboril-gold text-center mt-8">
                Seja bem-vindo à Tamboril. Seja bem-vindo a essa história.
              </p>
              
              {/* Icons Section */}
              <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mt-12">
                <button 
                  onClick={() => window.open('https://chat.whatsapp.com/HyAFg2Oog1s97R8Utl28qU', '_blank')}
                  className="flex flex-col items-center gap-3 p-6 bg-tamboril-gold/10 rounded-2xl hover:bg-tamboril-gold/20 transition-all duration-300 group"
                >
                  <Users className="h-12 w-12 text-tamboril-gold group-hover:scale-110 transition-transform" />
                  <span className="text-tamboril-earth font-medium">Conecte-se com a Tamboril</span>
                </button>
                
                <button 
                  onClick={() => window.open('https://vinicius-mendes-ribeiro-8a6xfw9.gamma.site/', '_blank')}
                  className="flex flex-col items-center gap-3 p-6 bg-tamboril-gold/10 rounded-2xl hover:bg-tamboril-gold/20 transition-all duration-300 group"
                >
                  <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-tamboril-gold group-hover:scale-110 transition-transform">
                    <img 
                      src={founderPhoto} 
                      alt="Vinicius Mendes Ribeiro - Fundador da Tamboril" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="text-tamboril-earth font-medium">Conheça nosso fundador</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-20 bg-tamboril-earth text-tamboril-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h3 className="text-2xl md:text-3xl font-bold mb-6">
            Conecte-se à Nossa Jornada
          </h3>
          <p className="text-lg text-tamboril-cream/80 mb-8 max-w-2xl mx-auto">
            Faça parte da comunidade Tamboril e acompanhe cada passo desta transformação.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              onClick={() => window.open('https://api.whatsapp.com/send/?phone=5564984128963&text&type=phone_number&app_absent=0', '_blank')}
              className="bg-tamboril-gold text-tamboril-earth hover:bg-tamboril-gold-light px-8 py-3"
            >
              Conversar no WhatsApp
            </Button>
            <Button 
              onClick={() => navigate('/')}
              variant="outline"
              className="border-tamboril-gold text-tamboril-gold hover:bg-tamboril-gold hover:text-tamboril-earth px-8 py-3"
            >
              Voltar ao Início
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default KnowMission;
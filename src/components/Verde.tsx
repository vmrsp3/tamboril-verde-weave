import { MessageCircle, Sparkles, Clock, Heart, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { HeroButton } from '@/components/ui/hero-button';
import { useNavigate } from 'react-router-dom';

const Verde = () => {
  const navigate = useNavigate();
  
  const features = [
    {
      icon: MessageCircle,
      title: 'Conexão Contemplativa',
      description: 'Sonhamos criar conversas que revelam a beleza oculta nos materiais transformados.',
    },
    {
      icon: Sparkles,
      title: 'Sabedoria do Cerrado',
      description: 'Compartilharemos conhecimentos ancestrais sobre este bioma subrepresentado.',
    },
    {
      icon: Clock,
      title: 'Reflexão Constante',
      description: 'Um espaço para pausa e conexão com valores mais profundos.',
    },
    {
      icon: Heart,
      title: 'Narrativas Verdadeiras',
      description: 'Cada material terá sua história de transformação honestamente contada.',
    },
  ];

  return (
    <section id="verde" className="py-24 bg-tamboril-cream/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Left Content */}
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 bg-tamboril-sage/20 text-tamboril-sage px-4 py-2 rounded-full text-sm font-medium">
                <MessageCircle className="h-4 w-4" />
                Assistente Inteligente
              </div>
              
              <h2 className="text-3xl lg:text-4xl font-bold text-foreground">
                Conheça o <span className="text-tamboril-sage">Verde</span>
              </h2>
              
              <p className="text-lg text-muted-foreground">
                Uma visão de futuro: um assistente que conectará pessoas ao Cerrado, 
                revelando histórias por trás de cada material transformado e filosofia por trás de cada criação.
              </p>
            </div>

            {/* Features Grid */}
            <div className="grid sm:grid-cols-2 gap-6">
              {features.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div key={index} className="space-y-3 animate-fade-in-up" style={{ animationDelay: `${index * 0.1}s` }}>
                    <div className="w-12 h-12 bg-tamboril-sage/10 rounded-xl flex items-center justify-center">
                      <Icon className="h-6 w-6 text-tamboril-sage" />
                    </div>
                    <h3 className="font-semibold text-foreground">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">{feature.description}</p>
                  </div>
                );
              })}
            </div>

            {/* CTA */}
            <div className="flex flex-col sm:flex-row gap-4">
              <HeroButton 
                variant="earth" 
                size="lg" 
                className="group"
                onClick={() => navigate('/verde-feedback')}
              >
                Conversar com Verde
                <MessageCircle className="h-5 w-5 group-hover:scale-110 transition-transform" />
              </HeroButton>
              
              <HeroButton 
                variant="outline" 
                size="lg"
                onClick={() => navigate('/verde-feedback')}
              >
                Ver Demonstração
              </HeroButton>
            </div>
          </div>

          {/* Right Content - Chat Preview */}
          <div className="relative">
            {/* Phone Mockup */}
            <div className="relative mx-auto max-w-sm">
              <div className="bg-card rounded-3xl shadow-branch border border-border/50 overflow-hidden animate-branch-grow">
                {/* Phone Header */}
                <div className="bg-tamboril-sage text-white p-4 flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Verde - Assistente Tamboril</h3>
                    <p className="text-xs opacity-90">online agora</p>
                  </div>
                </div>

                {/* Chat Messages */}
                <div className="p-4 space-y-4 h-96 overflow-y-auto bg-gradient-to-b from-tamboril-cream/10 to-background">
                  {/* Verde Message */}
                  <div className="flex items-start gap-2">
                    <div className="w-8 h-8 bg-tamboril-sage rounded-full flex items-center justify-center flex-shrink-0">
                      <Sparkles className="h-4 w-4 text-white" />
                    </div>
                    <div className="bg-tamboril-sage/10 rounded-2xl rounded-tl-sm p-3 max-w-xs">
                      <p className="text-sm">Olá! Sou o Verde 🌿 Como posso ajudar você a descobrir peças únicas hoje?</p>
                    </div>
                  </div>

                  {/* User Message */}
                  <div className="flex justify-end">
                    <div className="bg-tamboril-gold/20 rounded-2xl rounded-tr-sm p-3 max-w-xs">
                      <p className="text-sm">Procuro algo especial para decorar minha sala</p>
                    </div>
                  </div>

                  {/* Verde Response */}
                  <div className="flex items-start gap-2">
                    <div className="w-8 h-8 bg-tamboril-sage rounded-full flex items-center justify-center flex-shrink-0">
                      <Heart className="h-4 w-4 text-white" />
                    </div>
                    <div className="bg-tamboril-sage/10 rounded-2xl rounded-tl-sm p-3 max-w-xs">
                      <p className="text-sm">Perfeito! Temos vasos em cerâmica inspirados no Cerrado que podem transformar seu espaço. Posso mostrar algumas opções?</p>
                    </div>
                  </div>

                  {/* Typing indicator */}
                  <div className="flex items-start gap-2 animate-pulse">
                    <div className="w-8 h-8 bg-tamboril-sage rounded-full flex items-center justify-center flex-shrink-0">
                      <div className="w-2 h-2 bg-white rounded-full animate-bounce"></div>
                    </div>
                    <div className="bg-tamboril-sage/10 rounded-2xl rounded-tl-sm p-3">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-tamboril-sage/60 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-tamboril-sage/60 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-tamboril-sage/60 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Input Area */}
                <div className="p-4 border-t border-border/50">
                  <div className="flex items-center gap-2 bg-muted rounded-full px-4 py-2">
                    <span className="text-sm text-muted-foreground flex-1">Digite sua mensagem...</span>
                    <ArrowRight className="h-4 w-4 text-tamboril-sage" />
                  </div>
                </div>
              </div>

              {/* Floating Elements */}
              <div className="absolute -top-4 -right-4 w-8 h-8 bg-tamboril-gold/30 rounded-full animate-float-gentle"></div>
              <div className="absolute -bottom-6 -left-6 w-12 h-12 bg-tamboril-sage/20 rounded-full animate-float-gentle" style={{ animationDelay: '2s' }}></div>
            </div>
          </div>
        </div>

        {/* Vision Pillars */}
        <div className="mt-20 grid grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { number: '♡', label: 'Conexão' },
            { number: '∞', label: 'Sustentabilidade' },
            { number: '○', label: 'Contemplação' },
            { number: '◊', label: 'Transformação' },
          ].map((stat, index) => (
            <div key={index} className="text-center animate-fade-in-up" style={{ animationDelay: `${index * 0.1}s` }}>
              <div className="text-2xl lg:text-3xl font-bold text-tamboril-sage mb-2">{stat.number}</div>
              <div className="text-sm text-muted-foreground">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Verde;
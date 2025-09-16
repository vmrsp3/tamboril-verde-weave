import { Clock, Leaf, Package, Heart, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const Timeline = () => {
  const timelineData = [
    {
      id: 1,
      type: 'criacao',
      title: 'Nova Coleção de Cerâmica',
      description: 'Inspirada nas texturas do solo do Cerrado, nossa nova linha de cerâmica está tomando forma.',
      time: '2 horas atrás',
      icon: Package,
      color: 'tamboril-gold',
      image: null,
    },
    {
      id: 2,
      type: 'sustentabilidade',
      title: 'Plantio de 50 Mudas Nativas',
      description: 'Hoje plantamos mudas de pequi e buriti para restaurar 2 hectares do Cerrado.',
      time: '5 horas atrás',
      icon: Leaf,
      color: 'tamboril-sage',
      image: null,
    },
    {
      id: 3,
      type: 'comunidade',
      title: 'Oficina com Artesãs Locais',
      description: 'Compartilhamos técnicas ancestrais de tecelagem com 15 artesãs da região.',
      time: '1 dia atrás',
      icon: Users,
      color: 'tamboril-earth',
      image: null,
    },
    {
      id: 4,
      type: 'impacto',
      title: 'Família Beneficiada',
      description: 'A família Silva agora tem uma nova fonte de renda com a venda de fibras naturais.',
      time: '2 dias atrás',
      icon: Heart,
      color: 'accent',
      image: null,
    },
  ];

  const typeMap = {
    criacao: { label: 'Criação', color: 'bg-tamboril-gold' },
    sustentabilidade: { label: 'Sustentabilidade', color: 'bg-tamboril-sage' },
    comunidade: { label: 'Comunidade', color: 'bg-tamboril-earth' },
    impacto: { label: 'Impacto', color: 'bg-accent' },
  };

  return (
    <section id="timeline" className="py-24 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-tamboril-gold/10 text-tamboril-gold px-4 py-2 rounded-full text-sm font-medium mb-4">
            <Clock className="h-4 w-4" />
            Acontecendo Agora
          </div>
          
          <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
            Acompanhe Nossa <span className="text-tamboril-gold">Jornada</span>
          </h2>
          
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Cada momento é importante na construção de um futuro mais sustentável. 
            Veja o que estamos criando e impactando em tempo real.
          </p>
        </div>

        {/* Timeline */}
        <div className="relative">
          {/* Central Branch Line */}
          <div className="absolute left-1/2 transform -translate-x-0.5 w-1 h-full bg-gradient-to-b from-tamboril-gold via-tamboril-sage to-tamboril-earth rounded-full opacity-60"></div>

          {/* Timeline Items */}
          <div className="space-y-12">
            {timelineData.map((item, index) => {
              const Icon = item.icon;
              const isEven = index % 2 === 0;
              
              return (
                <div key={item.id} className={`relative flex items-center ${isEven ? 'justify-start' : 'justify-end'}`}>
                  {/* Central Node */}
                  <div className="absolute left-1/2 transform -translate-x-1/2 z-10">
                    <div className={`w-12 h-12 bg-${item.color} rounded-full flex items-center justify-center shadow-branch`}>
                      <Icon className="h-6 w-6 text-background" />
                    </div>
                  </div>

                  {/* Content Card */}
                  <div className={`w-full max-w-md ${isEven ? 'pr-8' : 'pl-8'}`}>
                    <Card className="shadow-soft hover:shadow-golden transition-all duration-300 animate-fade-in-up" style={{ animationDelay: `${index * 0.1}s` }}>
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <Badge variant="secondary" className={typeMap[item.type as keyof typeof typeMap].color}>
                            {typeMap[item.type as keyof typeof typeMap].label}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{item.time}</span>
                        </div>
                        <CardTitle className="text-lg">{item.title}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-muted-foreground">{item.description}</p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Branch Extension */}
                  <div className={`absolute top-6 w-8 h-px bg-gradient-to-r ${isEven ? 'from-tamboril-gold to-transparent left-1/2 ml-6' : 'from-transparent to-tamboril-gold right-1/2 mr-6'}`}></div>
                </div>
              );
            })}
          </div>

          {/* Growing Branches at Bottom */}
          <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2">
            <svg width="120" height="60" className="text-tamboril-gold/30 animate-branch-grow">
              <path d="M60 0 Q45 30 30 60 M60 0 Q75 30 90 60 M60 0 Q30 40 0 50 M60 0 Q90 40 120 50" 
                    stroke="currentColor" 
                    strokeWidth="2" 
                    fill="none" 
                    strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Call to Action */}
        <div className="text-center mt-16">
          <p className="text-muted-foreground mb-6">
            Quer acompanhar nossa jornada mais de perto?
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Badge variant="outline" className="text-tamboril-gold border-tamboril-gold/30 px-6 py-2 cursor-pointer hover:bg-tamboril-gold/10">
              Criação (12)
            </Badge>
            <Badge variant="outline" className="text-tamboril-sage border-tamboril-sage/30 px-6 py-2 cursor-pointer hover:bg-tamboril-sage/10">
              Sustentabilidade (8)
            </Badge>
            <Badge variant="outline" className="text-tamboril-earth border-tamboril-earth/30 px-6 py-2 cursor-pointer hover:bg-tamboril-earth/10">
              Comunidade (15)
            </Badge>
            <Badge variant="outline" className="text-accent border-accent/30 px-6 py-2 cursor-pointer hover:bg-accent/10">
              Impacto (23)
            </Badge>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Timeline;
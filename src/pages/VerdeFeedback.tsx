import { Leaf, ArrowLeft, MessageSquare, Users, Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';

const VerdeFeedback = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-background border-b border-border py-4">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => window.history.back()}
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-tamboril-sage rounded-full flex items-center justify-center">
                <Leaf className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-foreground">Verde Assistente</h1>
                <p className="text-sm text-muted-foreground">Projeto em Desenvolvimento</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="space-y-8">
          {/* Introduction */}
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-gradient-to-br from-tamboril-sage to-tamboril-gold rounded-full flex items-center justify-center mx-auto">
              <Leaf className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-foreground">O Verde está crescendo</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Como uma semente no Cerrado, o Verde Assistente está em processo de germinação. 
              Queremos que ele brote com a sabedoria e necessidades da nossa comunidade.
            </p>
          </div>

          {/* Vision Cards */}
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="border-tamboril-sage/20">
              <CardContent className="p-6 text-center space-y-4">
                <div className="w-12 h-12 bg-tamboril-sage/10 rounded-full flex items-center justify-center mx-auto">
                  <MessageSquare className="h-6 w-6 text-tamboril-sage" />
                </div>
                <h3 className="font-semibold text-foreground">Conversas Autênticas</h3>
                <p className="text-sm text-muted-foreground">
                  Um assistente que compreende a essência do Cerrado e fala sobre sustentabilidade com conhecimento verdadeiro.
                </p>
              </CardContent>
            </Card>

            <Card className="border-tamboril-gold/20">
              <CardContent className="p-6 text-center space-y-4">
                <div className="w-12 h-12 bg-tamboril-gold/10 rounded-full flex items-center justify-center mx-auto">
                  <Users className="h-6 w-6 text-tamboril-gold" />
                </div>
                <h3 className="font-semibold text-foreground">Construção Coletiva</h3>
                <p className="text-sm text-muted-foreground">
                  Cada feedback é como nutriente para o solo. Seu olhar ajuda o Verde a crescer forte e sábio.
                </p>
              </CardContent>
            </Card>

            <Card className="border-tamboril-earth/20">
              <CardContent className="p-6 text-center space-y-4">
                <div className="w-12 h-12 bg-tamboril-earth/10 rounded-full flex items-center justify-center mx-auto">
                  <Lightbulb className="h-6 w-6 text-tamboril-earth" />
                </div>
                <h3 className="font-semibold text-foreground">Sabedoria Compartilhada</h3>
                <p className="text-sm text-muted-foreground">
                  Transformando ideias em funcionalidades que realmente conectem pessoas à natureza e ao artesanato consciente.
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Feedback Form */}
          <Card className="border-tamboril-sage/30">
            <CardContent className="p-8">
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <h3 className="text-2xl font-semibold text-foreground">Plante sua ideia</h3>
                  <p className="text-muted-foreground">
                    Compartilhe suas expectativas, sonhos e necessidades para o Verde Assistente
                  </p>
                </div>

                <form className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">Seu nome</label>
                      <Input placeholder="Como posso te chamar?" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">Email (opcional)</label>
                      <Input type="email" placeholder="Para te dar retorno" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">
                      O que você gostaria que o Verde soubesse fazer?
                    </label>
                    <Textarea 
                      placeholder="Ex: Quero que ele me ajude a escolher peças para minha sala, ou que explique sobre o processo artesanal..."
                      className="min-h-[120px]"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">
                      Como você imagina conversando com o Verde?
                    </label>
                    <Textarea 
                      placeholder="Compartilhe sua visão: formal ou descontraído? Que tipo de linguagem faria você se sentir acolhido?"
                      className="min-h-[100px]"
                    />
                  </div>

                  <Button className="w-full bg-tamboril-sage hover:bg-tamboril-gold transition-all duration-300">
                    Plantar minha contribuição 🌱
                  </Button>
                </form>
              </div>
            </CardContent>
          </Card>

          {/* Current Status */}
          <div className="bg-gradient-to-r from-tamboril-sage/5 to-tamboril-gold/5 rounded-lg p-6 text-center">
            <h4 className="font-semibold text-foreground mb-2">Status atual do projeto</h4>
            <p className="text-muted-foreground mb-4">
              Estamos definindo a personalidade e funcionalidades do Verde com base no feedback da comunidade. 
              Previsão de lançamento: em breve! 🌿
            </p>
            <div className="flex justify-center gap-4">
              <Button variant="outline" size="sm">
                Ver atualizações
              </Button>
              <Button variant="ghost" size="sm">
                Quero ser notificado
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default VerdeFeedback;
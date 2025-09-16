import { useState } from 'react';
import { Menu, X, Leaf } from 'lucide-react';
import { Button } from '@/components/ui/button';

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const navigation = [
    { name: 'Início', href: '#home' },
    { name: 'Produtos', href: 'https://www.whatsapp.com/catalog/556484128963/?app_absent=0' },
    { name: 'Acontecendo Agora', href: '#timeline' },
    { name: 'Verde Assistente', href: '/verde-feedback' },
    { name: 'Universo Tamboril', href: '#universo' },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-golden-gradient rounded-full flex items-center justify-center">
              <Leaf className="h-5 w-5 text-foreground" />
            </div>
            <span className="text-xl font-semibold text-foreground">Tamboril</span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {navigation.map((item) => (
              <a
                key={item.name}
                href={item.href}
                className="text-muted-foreground hover:text-primary transition-colors duration-300 relative group"
              >
                {item.name}
                <span className="absolute inset-x-0 -bottom-1 h-0.5 bg-primary scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left"></span>
              </a>
            ))}
          </div>

          {/* WhatsApp Verde Button */}
          <div className="hidden md:block">
            <Button 
              variant="default" 
              className="bg-tamboril-sage hover:bg-tamboril-gold transition-all duration-300"
              onClick={() => window.location.href = '/verde-feedback'}
            >
              Fale com Verde
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-foreground"
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden absolute top-16 left-0 right-0 bg-background border-b border-border shadow-lg">
            <div className="px-4 py-4 space-y-4">
              {navigation.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  className="block text-muted-foreground hover:text-primary transition-colors"
                  onClick={() => setIsMenuOpen(false)}
                >
                  {item.name}
                </a>
              ))}
              <Button 
                className="w-full bg-tamboril-sage hover:bg-tamboril-gold"
                onClick={() => window.location.href = '/verde-feedback'}
              >
                Fale com Verde
              </Button>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};

export default Header;
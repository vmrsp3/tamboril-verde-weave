import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '@/lib/utils';

const FloatingWhatsApp = () => {
  return (
    <a
      href={buildWhatsAppUrl('Olá! Vim pelo site da Tamboril e gostaria de falar com o ateliê.')}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 min-w-12 min-h-12 bg-green-600 hover:bg-green-700 text-white p-3.5 rounded-full shadow-lg transition-all duration-300 hover:scale-105 motion-reduce:hover:scale-100 group flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tamboril-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      aria-label="Falar com o ateliê Tamboril no WhatsApp"
    >
      <MessageCircle className="h-6 w-6" />
      <span className="hidden sm:block absolute -top-11 right-0 bg-tamboril-obsidian border border-border text-foreground px-3 py-1 rounded-lg text-xs opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap shadow-md">
        Falar com o ateliê
      </span>
    </a>
  );
};

export default FloatingWhatsApp;

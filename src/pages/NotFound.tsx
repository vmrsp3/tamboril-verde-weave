import { useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-foreground px-4">
      <div className="text-center max-w-md p-8 rounded-2xl bg-card border border-border/80 shadow-manifesto-gold space-y-4">
        <span className="text-xs uppercase tracking-widest text-tamboril-gold font-semibold">
          TamborilArt Ateliê
        </span>
        <h1 className="text-5xl font-serif font-bold text-foreground">404</h1>
        <p className="text-base text-muted-foreground font-light">
          A página ou obra que você está procurando não existe ou foi movida.
        </p>
        <div className="pt-2">
          <a 
            href="/" 
            className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-tamboril-gold text-tamboril-obsidian font-semibold text-xs hover:bg-tamboril-gold-dark transition-colors shadow-sm"
          >
            Retornar ao Início
          </a>
        </div>
      </div>
    </div>
  );
};

export default NotFound;

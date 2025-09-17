import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import VerdeFeedback from "./pages/VerdeFeedback";
import DiscoverCerrado from "./pages/DiscoverCerrado";
import KnowMission from "./pages/KnowMission";
import Vision from "./pages/Vision";
import Mission from "./pages/Mission";
import Values from "./pages/Values";
import Purpose from "./pages/Purpose";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/verde-feedback" element={<VerdeFeedback />} />
          <Route path="/discover-cerrado" element={<DiscoverCerrado />} />
          <Route path="/know-mission" element={<KnowMission />} />
          <Route path="/vision" element={<Vision />} />
          <Route path="/mission" element={<Mission />} />
          <Route path="/values" element={<Values />} />
          <Route path="/purpose" element={<Purpose />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

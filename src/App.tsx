import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Index from "./pages/Index";
import About from "./pages/About";
import Catalog from "./pages/Catalog";
import ProductDetail from "./pages/ProductDetail";
import Checkout from "./pages/Checkout";
import OrderConfirmation from "./pages/OrderConfirmation";
import NotFound from "./pages/NotFound";
import { CartProvider } from "./context/CartContext";
import CartSheet from "./components/cart/CartSheet";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <CartProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <CartSheet />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/sobre" element={<About />} />
            <Route path="/catalogo" element={<Catalog />} />
            <Route path="/produto/:slug" element={<ProductDetail />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/pedido-confirmado/:orderId" element={<OrderConfirmation />} />
            <Route path="/carrinho" element={<Navigate to="/checkout" replace />} />
            
            {/* Redirecionamentos de rotas conceituais antigas para a página unificada do Manifesto */}
            <Route path="/know-mission" element={<Navigate to="/sobre" replace />} />
            <Route path="/discover-cerrado" element={<Navigate to="/sobre" replace />} />
            <Route path="/mission" element={<Navigate to="/sobre" replace />} />
            <Route path="/vision" element={<Navigate to="/sobre" replace />} />
            <Route path="/values" element={<Navigate to="/sobre" replace />} />
            <Route path="/purpose" element={<Navigate to="/sobre" replace />} />
            <Route path="/verde-feedback" element={<Navigate to="/sobre" replace />} />

            {/* Catch-all route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

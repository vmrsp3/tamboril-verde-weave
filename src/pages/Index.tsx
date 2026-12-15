import Header from '@/components/Header';
import Hero from '@/components/Hero';
import CategoryGrid from '@/components/home/CategoryGrid';
import FeaturedProducts from '@/components/home/FeaturedProducts';
import FounderManifesto from '@/components/home/FounderManifesto';
import BrandValues from '@/components/home/BrandValues';
import Footer from '@/components/Footer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <Hero />
        <CategoryGrid />
        <FeaturedProducts />
        <FounderManifesto />
        <BrandValues />
      </main>
      <Footer />
      <FloatingWhatsApp />
    </div>
  );
};

export default Index;

import Hero from '@/components/home/Hero';
import ProductShowcase from '@/components/home/ProductShowcase';
import MenuSection from '@/components/home/MenuSection';
import VisitSection from '@/components/home/VisitSection';
import Footer from '@/components/home/Footer';
import CookieBuilder from '@/components/builder/CookieBuilder';

export default function Home() {
  return (
    <div style={{ position: 'relative' }}>
      <Hero />
      <CookieBuilder />
      <ProductShowcase />
      <MenuSection />
      <VisitSection />
      <Footer />
    </div>
  );
}

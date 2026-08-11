import type { Metadata } from 'next';
import TopNav from '@/components/layout/TopNav';
import Footer from '@/components/layout/Footer';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'Kinsco Cafe',
  description: 'Special flavors designed to be shared.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div style={{ position: 'relative', overflowX: 'hidden' }}>
          <TopNav />
          {/*
            The 63px gutter originally reserved space for the fixed checkerboard strips.
            They're gone, but page content keeps the gutter so widths and line lengths
            stay put. The nav sits outside it, so the mascot stays tight to the edge.
          */}
          {/* Footer shares the gutter so its rule lines up with page content. */}
          <div style={{ padding: '0 63px' }}>
            {children}
            <Footer />
          </div>
        </div>
      </body>
    </html>
  );
}

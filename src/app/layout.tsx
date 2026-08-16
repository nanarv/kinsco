import type { Metadata } from 'next';
import TopNav from '@/components/layout/TopNav';
import Footer from '@/components/layout/Footer';
import { PAGE_GUTTER } from '@/lib/theme';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'Kinsco Cafe',
  description: 'Special flavors designed to be shared.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {/*
          Column layout so the footer settles at the bottom on short pages and, more
          importantly, so a page can claim the leftover height between nav and footer
          instead of guessing at it — see DoorEntrance, which centres itself in it.
        */}
        <div
          style={{
            position: 'relative',
            overflowX: 'hidden',
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <TopNav />
          {/*
            The 63px gutter originally reserved space for the fixed checkerboard strips.
            They're gone, but page content keeps the gutter so widths and line lengths
            stay put. The nav sits outside it, so the mascot stays tight to the edge.
            The footer shares the gutter so its rule lines up with page content.
          */}
          <div
            style={{
              padding: `0 ${PAGE_GUTTER}px`,
              flex: '1 0 auto',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {children}
            <Footer />
          </div>
        </div>
      </body>
    </html>
  );
}

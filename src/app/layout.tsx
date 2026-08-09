import type { Metadata } from 'next';
import CheckerboardBorder from '@/components/layout/CheckerboardBorder';
import TopNav from '@/components/layout/TopNav';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'Kinsco Cafe',
  description: 'Special flavors designed to be shared.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div
          style={{
            position: 'relative',
            overflowX: 'hidden',
            padding: '0 63px',
          }}
        >
          <CheckerboardBorder />
          <TopNav />
          {children}
        </div>
      </body>
    </html>
  );
}

import type { Metadata } from 'next';
import TopNav from '@/components/layout/TopNav';
import Footer from '@/components/layout/Footer';
import { PAGE_GUTTER, PAGE_MAX } from '@/lib/theme';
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
            The site's one and only page container: a PAGE_MAX column, centered, with a
            gutter each side. max-width counts the gutter in because padding is inside the
            box (box-sizing: border-box globally), so the content itself lands on PAGE_MAX.
            Every page inherits this and sets vertical padding only — see PAGE_MAX's note
            in src/lib/theme.ts.

            The nav and the footer are both outside it, on the OUTBOARD_RIGHT rail: they're
            the site's furniture rather than its content, and they need the whole window to
            measure against. Only what's between them is held to the column.
          */}
          <div
            style={{
              width: '100%',
              maxWidth: PAGE_MAX + PAGE_GUTTER * 2,
              margin: '0 auto',
              padding: `0 ${PAGE_GUTTER}px`,
              flex: '1 0 auto',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {children}
          </div>
          <Footer />
        </div>
      </body>
    </html>
  );
}

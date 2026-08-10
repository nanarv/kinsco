import Link from 'next/link';
import Image from 'next/image';

export default function TopNav() {
  return (
    <nav
      style={{
        position: 'relative',
        zIndex: 20,
        display: 'flex',
        alignItems: 'center',
        padding: '16px 64px 16px 24px',
        fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
      }}
    >
      {/* Home is the town (the three areas), not the door screen at `/` —
          visitors shouldn't have to re-open the door to get back. */}
      <Link href="/town" style={{ display: 'block', lineHeight: 0 }}>
        <Image
          src="/bunmascot-crown-thicker.webp"
          alt="Kinsco home"
          width={388}
          height={522}
          priority
          style={{ height: 48, width: 'auto', display: 'block' }}
        />
      </Link>
    </nav>
  );
}

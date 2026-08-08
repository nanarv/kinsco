import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { seedDatabase } from '@/lib/seedData';

// Temporary: lets us (re-)seed production data through the already-authenticated
// admin session, since the production DATABASE_URL is marked "Sensitive" in Vercel
// and can't be pulled locally to run prisma/seed.ts directly. Remove once the
// database has real Kinsco-authored pop-ups/menu items instead of seed placeholders.
export async function POST() {
  await seedDatabase(prisma);
  const popUpCount = await prisma.popUp.count();
  const menuItemCount = await prisma.menuItem.count();
  return NextResponse.json({ ok: true, popUpCount, menuItemCount });
}

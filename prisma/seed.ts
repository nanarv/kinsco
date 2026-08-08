import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '../lib/generated/prisma/client';

const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? 'file:./dev.db' });
const prisma = new PrismaClient({ adapter });

// Global menu catalog — shared across every pop-up, exact copy/prices from the design handoff.
const MENU_ITEMS = [
  {
    id: 'mangorice',
    name: 'Mango Sticky Rice Cookie',
    description: 'Brown-butter coconut cookie, coconut mochi center, mango chunks, toasted coconut',
    priceCents: 550,
    imagePath: '/photo-mangorice.png',
  },
  {
    id: 'matchastraw',
    name: 'Matcha Strawberry Cookie',
    description: 'Matcha cookie with a strawberry mochi center and freeze-dried strawberry',
    priceCents: 550,
    imagePath: '/photo-mango.png',
  },
  {
    id: 'earlgrey',
    name: 'Earl Grey Sesame Cookie',
    description: 'Earl Grey–infused butter cookie with house-made toasted sesame paste',
    priceCents: 550,
    imagePath: '/photo-earlgrey.png',
  },
  {
    id: 'dalgona',
    name: 'Dalgona Cookie',
    description: 'Whipped coffee cookie with a burnt-sugar top',
    priceCents: 500,
    imagePath: '/photo-dalgona.png',
  },
  {
    id: 'coconutbun',
    name: 'Matcha Coconut Bun',
    description: 'Soft milk bread bun filled with matcha coconut cream, topped with toasted coconut',
    priceCents: 600,
    imagePath: '/photo-coconutbun.png',
  },
  {
    id: 'sesamebun',
    name: 'Black Sesame Bun',
    description: 'Milk bun filled with black sesame paste',
    priceCents: 600,
    imagePath: '/photo-sesamebun.png',
  },
];

const SLOTS = ['10:00 AM – 12:00 PM', '12:00 PM – 2:00 PM', '2:00 PM – 4:00 PM'];

const POPUPS = [
  {
    slug: 'haibayo',
    name: 'Kinsco × Haibayo',
    description: 'The full cookie lineup plus two buns we are baking only for this weekend.',
    eventDate: 'Saturday, August 22',
    eventTime: '10:00 AM – 5:00 PM',
    location: '1159 N Damen Ave, Chicago',
    status: 'open' as const,
    pickupNote: 'Pre-orders held at the Haibayo counter, 10:00 AM – 2:00 PM. Anything left goes to walk-ups.',
    hostLabel: 'ABOUT THE HOST',
    hostNote: 'Haibayo roasts in Ukrainian Village and pours a cold brew that goes well with a sesame cookie.',
    capacityNote: '38 of 120 boxes claimed',
    sortOrder: 0,
    featured: [
      { id: 'mangorice', note: 'Coconut mochi center' },
      { id: 'earlgrey', note: 'House-made sesame paste' },
      { id: 'coconutbun', note: 'Weekend only' },
    ],
  },
  {
    slug: 'logan',
    name: 'Logan Square Farmers Market',
    description: 'A folding table, a stack of boxes, and whatever came out of the oven that morning.',
    eventDate: 'Sunday, August 30',
    eventTime: '9:00 AM – 2:00 PM',
    location: '3107 W Logan Blvd, Chicago',
    status: 'walkup' as const,
    pickupNote: 'No pre-orders at markets. We bring roughly 90 pastries and stay until they are gone.',
    hostLabel: 'GOOD TO KNOW',
    hostNote: 'Cash and card both fine. We are usually near the Milwaukee Ave entrance, under the red umbrella.',
    capacityNote: 'Arrive before 11 AM for cookies',
    sortOrder: 1,
    featured: [
      { id: 'matchastraw', note: 'Brings out the most' },
      { id: 'sesamebun', note: 'Market regular' },
    ],
  },
  {
    slug: 'drop',
    name: 'Late Summer Drop',
    description: 'One hundred boxes of six, built around the last good mangoes of the year.',
    eventDate: 'Orders open Friday, September 4',
    eventTime: 'Pickup Sept 12–13, 11 AM – 5 PM',
    location: 'Kinsco kitchen, 2214 W Chicago Ave',
    status: 'few' as const,
    pickupNote: 'Choose a 30-minute pickup window at checkout. Boxes not collected by Sunday 5 PM are donated.',
    hostLabel: 'WHAT IS IN THE BOX',
    hostNote: "Two mango sticky rice, two matcha strawberry, one earl grey sesame, one baker's pick.",
    capacityNote: '11 of 100 boxes left',
    sortOrder: 2,
    featured: [
      { id: 'mangorice', note: '×2 per box' },
      { id: 'matchastraw', note: '×2 per box' },
      { id: 'earlgrey', note: '×1 per box' },
    ],
  },
  {
    slug: 'class',
    name: 'Mochi-Center Cookie Class',
    description: 'Two and a half hours on filled cookies. You leave with dough, six baked, and the recipe.',
    eventDate: 'Saturday, September 19',
    eventTime: '1:00 PM – 3:30 PM',
    location: 'Kinsco kitchen, 2214 W Chicago Ave',
    status: 'soldout' as const,
    pickupNote: 'Twelve seats, aprons provided. Doors open 12:45 PM.',
    hostLabel: 'WAITLIST',
    hostNote: 'Seats open up most weeks. Waitlisted names are emailed in order, usually two days before.',
    capacityNote: '9 people waiting',
    sortOrder: 3,
    featured: [
      { id: 'dalgona', note: 'Taught this session' },
      { id: 'coconutbun', note: 'Demo only' },
    ],
  },
  {
    slug: 'osmium',
    name: 'Kinsco × Osmium Coffee',
    description: 'Sold out in two hours. We will be back in the fall with more boxes.',
    eventDate: 'Saturday, July 11',
    eventTime: '10:00 AM – 1:00 PM',
    location: '904 N Ashland Ave, Chicago',
    status: 'past' as const,
    pickupNote: 'This event has ended.',
    hostLabel: 'RECAP',
    hostNote: '140 pastries out the door before noon. The earl grey sesame went first, again.',
    capacityNote: 'Join the list for the next one',
    sortOrder: 4,
    featured: [{ id: 'earlgrey', note: 'Sold out first' }],
  },
];

async function main() {
  console.log('Seeding menu items...');
  for (const [i, item] of MENU_ITEMS.entries()) {
    await prisma.menuItem.upsert({
      where: { id: item.id },
      update: {},
      create: { ...item, sortOrder: i },
    });
  }

  console.log('Seeding pop-ups...');
  for (const popup of POPUPS) {
    const created = await prisma.popUp.upsert({
      where: { slug: popup.slug },
      update: {},
      create: {
        slug: popup.slug,
        name: popup.name,
        description: popup.description,
        eventDate: popup.eventDate,
        eventTime: popup.eventTime,
        location: popup.location,
        status: popup.status,
        pickupNote: popup.pickupNote,
        hostLabel: popup.hostLabel,
        hostNote: popup.hostNote,
        capacityNote: popup.capacityNote,
        sortOrder: popup.sortOrder,
      },
    });

    // Only "open"/"few" events get pickup slots — matches the handoff (walkup/soldout/past
    // events never reach the pre-order page).
    if (popup.status === 'open' || popup.status === 'few') {
      for (const [i, label] of SLOTS.entries()) {
        await prisma.pickupSlot.upsert({
          where: { id: `${created.id}-slot-${i}` },
          update: {},
          create: { id: `${created.id}-slot-${i}`, popUpId: created.id, label, sortOrder: i },
        });
      }
    }

    for (const [i, f] of popup.featured.entries()) {
      await prisma.popUpFeaturedItem.upsert({
        where: { popUpId_menuItemId: { popUpId: created.id, menuItemId: f.id } },
        update: {},
        create: { popUpId: created.id, menuItemId: f.id, note: f.note, sortOrder: i },
      });
    }
  }

  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

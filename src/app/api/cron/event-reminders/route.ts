import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { EVENT_TIMEZONE } from '@/lib/orderConstants';
import { sendPickupReminderEmail } from '@/lib/orderEmails';

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

// eventStartDate is a plain calendar date (no meaningful time component), so it's read
// with UTC getters above. "Today" for the business, on the other hand, has to account
// for the clock — vercel.json fires this route once a day at 06:05 UTC (00:05 CDT /
// 01:05 CST), a fixed offset chosen to land shortly after EVENT_TIMEZONE's midnight in
// both DST states, since Vercel Cron schedules are UTC-only and don't shift for DST.
function businessToday(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: EVENT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

// A checkout the customer abandoned normally resolves via checkout.session.expired, but
// a webhook can be missed (outage, misconfigured endpoint). This stops those rows sitting
// in PENDING_PAYMENT forever and skewing the admin's order views.
const ABANDONED_AFTER_MS = 48 * 60 * 60 * 1000;

async function cancelStaleUnpaidOrders(): Promise<number> {
  const { count } = await prisma.order.updateMany({
    where: { status: 'PENDING_PAYMENT', createdAt: { lt: new Date(Date.now() - ABANDONED_AFTER_MS) } },
    data: { status: 'CANCELED' },
  });
  return count;
}

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const today = businessToday();
  const duePopUps = await prisma.popUp.findMany({
    where: { eventStartDate: { not: null }, reminderSentAt: null },
  });

  let sent = 0;
  let popUpsReminded = 0;

  for (const popUp of duePopUps) {
    const eventDay = isoDate(popUp.eventStartDate!);
    if (eventDay > today) continue; // event hasn't arrived yet — leave reminderSentAt null and recheck tomorrow

    if (eventDay === today) {
      // PAID only. While payment was mocked, PENDING_PAYMENT effectively meant "ordered";
      // now it means the customer opened checkout and never paid, and telling them to
      // come pick something up would promise food they were never charged for.
      const orders = await prisma.order.findMany({
        where: { popUpId: popUp.id, status: 'PAID' },
      });
      for (const order of orders) {
        const ok = await sendPickupReminderEmail(
          { customerName: order.customerName, customerEmail: order.customerEmail, pickupCode: order.pickupCode },
          popUp,
        );
        if (ok) sent++;
      }
      popUpsReminded++;
    }
    // eventDay < today means the cron missed its window (e.g. downtime) — stamp it
    // handled without sending, since a "pickup today" email for an event that already
    // happened would just confuse people.

    await prisma.popUp.update({ where: { id: popUp.id }, data: { reminderSentAt: new Date() } });
  }

  const staleOrdersCanceled = await cancelStaleUnpaidOrders();

  return NextResponse.json({
    ok: true,
    checked: duePopUps.length,
    popUpsReminded,
    emailsSent: sent,
    staleOrdersCanceled,
  });
}

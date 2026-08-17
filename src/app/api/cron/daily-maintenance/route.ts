import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { AUDIT_RETENTION_DAYS } from '@/lib/audit';

// Sweeps the audit trail, which would otherwise keep addresses indefinitely. Used to
// also send pickup reminder emails for pop-up orders — that responsibility moved with
// the rest of the ordering system to preorder.kinscocafe.com (kinsco-order#11).
async function pruneExpiredAuditLogs(): Promise<number> {
  const cutoff = new Date(Date.now() - AUDIT_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const { count } = await prisma.auditLog.deleteMany({ where: { createdAt: { lt: cutoff } } });
  return count;
}

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const auditLogsPruned = await pruneExpiredAuditLogs();

  return NextResponse.json({ ok: true, auditLogsPruned });
}

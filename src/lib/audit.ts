import type { NextRequest } from 'next/server';
import type { Prisma } from '@/lib/generated/prisma/client';
import { prisma } from '@/lib/prisma';

/**
 * Every audited action. Kept as one list so the set is greppable and the admin viewer can
 * offer a filter without scraping the database for distinct values.
 *
 * Naming: `subject.verb`, subject in snake_case matching the model where there is one.
 */
export const AUDIT_ACTIONS = {
  adminLogin: 'admin.login',
  adminLoginFailed: 'admin.login_failed',
  adminLogout: 'admin.logout',

  popUpCreate: 'popup.create',
  popUpUpdate: 'popup.update',
  popUpDelete: 'popup.delete',
  popUpItemsChange: 'popup.items_change',

  menuItemCreate: 'menu_item.create',
  menuItemUpdate: 'menu_item.update',
  menuItemDelete: 'menu_item.delete',

  setCreate: 'set.create',
  setUpdate: 'set.update',
  setDelete: 'set.delete',
  setItemsChange: 'set.items_change',

  imageUpload: 'image.upload',

  orderCancel: 'order.cancel',
  orderPaid: 'order.paid',
  orderConfirmationResend: 'order.confirmation_resend',
  ordersExport: 'orders.export',

  galleryCookieDelete: 'gallery_cookie.delete',

  preorderCheckoutStarted: 'preorder.checkout_started',

  customerSignup: 'customer.signup',
  customerLogin: 'customer.login',
} as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS];

export type AuditActorType = 'admin' | 'customer' | 'guest' | 'system';

export interface AuditActor {
  type: AuditActorType;
  label?: string;
  id?: string | null;
  ip?: string;
  userAgent?: string;
}

export interface AuditEntry {
  action: AuditAction;
  actor: AuditActor;
  targetType?: string;
  targetId?: string;
  summary?: string;
  details?: Prisma.InputJsonValue;
}

// Enough to identify a client, short enough that a spoofed 8KB header can't bloat the table.
const MAX_USER_AGENT = 300;

/**
 * The caller's address as the platform reports it. `x-forwarded-for` is a list appended to
 * by each hop, so the first entry is the client; on Vercel the trailing entries are its own
 * proxies. Spoofable in principle by anything upstream of the platform, which is why this is
 * evidence rather than authentication.
 */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return headers.get('x-real-ip')?.trim() ?? '';
}

/** The actor behind an admin-console request. There is one shared admin password, so the
 * only distinguishing information available is the request's own. */
export function adminActor(req: NextRequest | Request): AuditActor {
  return { type: 'admin', label: 'admin', ...requestInfo(req) };
}

/** The actor behind a public request — a signed-in customer if there is one, otherwise the
 * guest and whatever they typed into the form. */
export function publicActor(
  req: NextRequest | Request,
  customer?: { id: string; email: string } | null,
  fallbackLabel = '',
): AuditActor {
  return customer
    ? { type: 'customer', label: customer.email, id: customer.id, ...requestInfo(req) }
    : { type: 'guest', label: fallbackLabel, ...requestInfo(req) };
}

function requestInfo(req: NextRequest | Request): { ip: string; userAgent: string } {
  return {
    ip: clientIp(req.headers),
    userAgent: (req.headers.get('user-agent') ?? '').slice(0, MAX_USER_AGENT),
  };
}

/**
 * Writes one audit row. Never throws and never rejects — mirroring lib/email.ts's posture,
 * because the caller has already performed the action being described and must not fail
 * afterwards over the record of it. A failure is logged to the server console, which is the
 * only place left to say it.
 *
 * Callers should await it: the row is cheap, and a floating promise in a serverless function
 * can be cut off when the response is returned.
 */
export async function recordAudit(entry: AuditEntry): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        action: entry.action,
        actorType: entry.actor.type,
        actorLabel: entry.actor.label ?? '',
        actorId: entry.actor.id ?? null,
        ip: entry.actor.ip ?? '',
        userAgent: entry.actor.userAgent ?? '',
        targetType: entry.targetType ?? '',
        targetId: entry.targetId ?? '',
        summary: entry.summary ?? '',
        details: entry.details,
      },
    });
  } catch (err) {
    console.error('Failed to write audit log', { action: entry.action, err });
  }
}

/** How long the trail is kept. Long enough to investigate a dispute a season later, short
 * enough that the table isn't an indefinite archive of addresses. Enforced by the daily cron. */
export const AUDIT_RETENTION_DAYS = 180;

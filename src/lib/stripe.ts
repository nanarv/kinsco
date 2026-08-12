import Stripe from 'stripe';

let stripe: Stripe | null = null;

/**
 * Lazy so a missing STRIPE_SECRET_KEY fails on the first payment request rather than
 * at import time — `next build` loads route modules, and throwing there would break
 * builds on any environment that hasn't been given the key yet.
 *
 * No apiVersion is pinned: the installed SDK's default always matches the types it
 * ships with, whereas a hardcoded version silently drifts out of date on upgrade.
 */
export function getStripe(): Stripe {
  if (!stripe) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error('STRIPE_SECRET_KEY is not set');
    stripe = new Stripe(key);
  }
  return stripe;
}

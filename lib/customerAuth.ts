// Customer accounts: real per-user passwords, unlike the single shared admin password.
// Runs only in the Node runtime (API routes, Server Components) — never gated by
// proxy.ts/Edge middleware — so this uses node:crypto directly rather than Web Crypto.
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { prisma } from '@/lib/prisma';

export const CUSTOMER_SESSION_COOKIE = 'kinsco_customer_session';
const SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const SCRYPT_KEYLEN = 64;

function getSecret(): string {
  const secret = process.env.CUSTOMER_SESSION_SECRET;
  if (!secret) throw new Error('CUSTOMER_SESSION_SECRET is not set');
  return secret;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hashHex] = stored.split(':');
  if (!salt || !hashHex) return false;
  const candidate = scryptSync(password, salt, SCRYPT_KEYLEN);
  const expected = Buffer.from(hashHex, 'hex');
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

function sign(payload: string): string {
  return createHmac('sha256', getSecret()).update(payload).digest('base64url');
}

export function createSessionToken(customerId: string, tokenVersion: number): string {
  const payload = `customer.${customerId}.${tokenVersion}.${Date.now()}`;
  return `${payload}.${sign(payload)}`;
}

interface SessionPayload {
  customerId: string;
  tokenVersion: number;
}

function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token) return null;
  const lastDot = token.lastIndexOf('.');
  if (lastDot === -1) return null;
  const payload = token.slice(0, lastDot);
  const signature = token.slice(lastDot + 1);

  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

  const parts = payload.split('.');
  if (parts.length !== 4 || parts[0] !== 'customer') return null;
  const [, customerId, tokenVersionRaw, issuedAtRaw] = parts;
  const tokenVersion = Number(tokenVersionRaw);
  const issuedAt = Number(issuedAtRaw);
  if (!Number.isFinite(tokenVersion) || !Number.isFinite(issuedAt)) return null;
  if (Date.now() - issuedAt >= SESSION_MAX_AGE_MS) return null;

  return { customerId, tokenVersion };
}

/** Verifies the session token and re-checks tokenVersion against the live Customer
 * row, so a password change (which bumps tokenVersion) invalidates old cookies
 * without needing a revocable sessions table. Returns the full Customer row —
 * callers must not forward `passwordHash` back to the client. */
export async function getCurrentCustomer(token: string | undefined | null) {
  const payload = verifySessionToken(token);
  if (!payload) return null;
  const customer = await prisma.customer.findUnique({ where: { id: payload.customerId } });
  if (!customer || customer.tokenVersion !== payload.tokenVersion) return null;
  return customer;
}

export function publicCustomer(customer: { id: string; name: string; email: string }) {
  return { id: customer.id, name: customer.name, email: customer.email };
}

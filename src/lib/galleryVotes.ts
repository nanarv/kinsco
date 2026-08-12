import { createHash, randomUUID } from 'node:crypto';
import { prisma } from '@/lib/prisma';

/**
 * Upvoting is anonymous — there are no accounts on the public site — so a voter is
 * identified by an opaque random id parked in a long-lived httpOnly cookie. That
 * identifies a *browser*, not a person: clearing cookies or opening a private window
 * gets you a new identity, which is what MAX_VOTES_PER_IP is for. There's deliberately
 * no signature on the value; a forged id is no more useful than a cleared one.
 */
export const VOTER_COOKIE = 'kinsco_voter';

// ~13 months, the longest lifetime Chrome and Safari will honour. Refreshed on every
// vote, so a regular visitor keeps the same identity indefinitely.
const VOTER_COOKIE_MAX_AGE = 60 * 60 * 24 * 400;

/** One upvote per browser per day, across the whole gallery — spend it on a cookie and
 * every other card is spent too. A rolling window rather than a calendar day, so voting
 * at 11:59pm doesn't buy a second vote a minute later. */
export const VOTE_COOLDOWN_MS = 24 * 60 * 60 * 1000;

/** Second line of defence, against someone clearing cookies in a loop. A backstop, not
 * a real limit — households, cafés and mobile carriers all share an address, and with
 * one vote per browser per day a blocked genuine voter has no way to try again. Tune
 * it up if a busy pop-up ever trips it. */
export const MAX_VOTES_PER_IP = 10;

export function newVoterId(): string {
  return randomUUID();
}

export function voterCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: VOTER_COOKIE_MAX_AGE,
  };
}

/** Salted so the vote table holds no raw IP addresses — the hash only ever needs to be
 * comparable to other hashes from the same deployment, never reversible. */
export function hashIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  const ip = (forwarded ? forwarded.split(',')[0] : (headers.get('x-real-ip') ?? '')).trim();
  return createHash('sha256')
    .update(`${process.env.ADMIN_SESSION_SECRET ?? ''}:${ip}`)
    .digest('hex');
}

export interface VoterState {
  /** Today's vote is gone — every card renders unclickable, not just the one voted for. */
  spent: boolean;
  /** What it was spent on, so that card can show a filled arrow rather than a dimmed one.
   * At most one entry, since a browser only gets the one vote per window. */
  votedCookieIds: Set<string>;
}

/** What the gallery needs to render this browser's buttons honestly on first paint,
 * instead of letting it click into a 429 to find out. */
export async function getVoterState(voterId: string | undefined): Promise<VoterState> {
  if (!voterId) return { spent: false, votedCookieIds: new Set() };

  const since = new Date(Date.now() - VOTE_COOLDOWN_MS);
  const [voter, votes] = await Promise.all([
    prisma.galleryVoter.findUnique({ where: { id: voterId }, select: { lastVotedAt: true } }),
    prisma.galleryCookieVote.findMany({
      where: { voterId, lastVotedAt: { gte: since } },
      select: { cookieId: true },
    }),
  ]);

  return {
    spent: voter !== null && voter.lastVotedAt > since,
    votedCookieIds: new Set(votes.map((vote) => vote.cookieId)),
  };
}

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  MAX_VOTES_PER_IP,
  VOTER_COOKIE,
  VOTE_COOLDOWN_MS,
  hashIp,
  newVoterId,
  voterCookieOptions,
} from '@/lib/galleryVotes';

const ALREADY_VOTED = 'You’ve used today’s upvote — come back tomorrow.';
const TOO_MANY_FROM_IP = 'That’s a lot of votes from your network today — try again tomorrow.';

/** Thrown inside the transaction when the cooldown guard rejects the write, so the
 * whole thing rolls back instead of incrementing the cookie's count. */
class OnCooldownError extends Error {}

function isUniqueViolation(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2002';
}

/**
 * Upvote a gallery cookie. One upvote per browser per rolling 24h for the gallery as a
 * whole — spend it here and every other cookie is spent too. The browser is a
 * cookie-borne random id (lib/galleryVotes.ts), and the limit lives in the database
 * rather than in the session so it survives closing the browser.
 *
 * Always answers with this cookie's current count and whether the browser's vote is
 * spent, so a rejection still leaves the button showing the truth.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const voterId = req.cookies.get(VOTER_COOKIE)?.value || newVoterId();
  const ipHash = hashIp(req.headers);
  const now = new Date();
  const cutoff = new Date(now.getTime() - VOTE_COOLDOWN_MS);

  // Re-set on every request, so an active voter's identity never quietly expires.
  const respond = (body: Record<string, unknown>, status: number) => {
    const res = NextResponse.json(body, { status });
    res.cookies.set(VOTER_COOKIE, voterId, voterCookieOptions());
    return res;
  };

  const cookie = await prisma.galleryCookie.findUnique({ where: { id }, select: { voteCount: true } });
  if (!cookie) {
    return respond({ error: 'That cookie is no longer in the gallery.' }, 404);
  }

  const voter = await prisma.galleryVoter.findUnique({
    where: { id: voterId },
    select: { lastVotedAt: true },
  });
  if (voter && voter.lastVotedAt > cutoff) {
    // `voted` is about *this* cookie: today's vote may well have gone to another one,
    // and its card should stay dim rather than claim a vote it didn't get.
    const own = await prisma.galleryCookieVote.findUnique({
      where: { cookieId_voterId: { cookieId: id, voterId } },
      select: { lastVotedAt: true },
    });
    return respond(
      {
        error: ALREADY_VOTED,
        count: cookie.voteCount,
        spent: true,
        voted: own !== null && own.lastVotedAt > cutoff,
      },
      429,
    );
  }

  // Cookie-clearing guard: how many *other* browsers on this address have voted at all
  // inside the window. A backstop against a script, not a per-household quota.
  const votersFromSameIp = await prisma.galleryVoter.count({
    where: { ipHash, lastVotedAt: { gte: cutoff }, id: { not: voterId } },
  });
  if (votersFromSameIp >= MAX_VOTES_PER_IP) {
    return respond({ error: TOO_MANY_FROM_IP, count: cookie.voteCount, spent: true, voted: false }, 429);
  }

  try {
    const voteCount = await prisma.$transaction(async (tx) => {
      // This is the whole limit: one row per browser, guarded on its own lastVotedAt.
      // Two clicks on two different cookies both clear the read above, but only one
      // matches here — which is why the check can't live on the per-cookie rows.
      if (voter) {
        const { count } = await tx.galleryVoter.updateMany({
          where: { id: voterId, lastVotedAt: { lt: cutoff } },
          data: { lastVotedAt: now, ipHash },
        });
        if (count === 0) throw new OnCooldownError();
      } else {
        await tx.galleryVoter.create({ data: { id: voterId, ipHash, lastVotedAt: now } });
      }

      await tx.galleryCookieVote.upsert({
        where: { cookieId_voterId: { cookieId: id, voterId } },
        create: { cookieId: id, voterId, lastVotedAt: now },
        update: { voteCount: { increment: 1 }, lastVotedAt: now },
      });

      const updated = await tx.galleryCookie.update({
        where: { id },
        data: { voteCount: { increment: 1 } },
        select: { voteCount: true },
      });
      return updated.voteCount;
    });

    return respond({ count: voteCount, spent: true, voted: true }, 200);
  } catch (err) {
    // P2002 = a concurrent first vote from this same browser won the primary key.
    if (err instanceof OnCooldownError || isUniqueViolation(err)) {
      return respond({ error: ALREADY_VOTED, count: cookie.voteCount, spent: true, voted: false }, 429);
    }
    throw err;
  }
}

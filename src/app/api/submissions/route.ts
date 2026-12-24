import { NextResponse } from "next/server";
import { z } from "zod";
import { findProblem } from "@/content/problems";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { judge } from "@/lib/judge";
import { ensurePlayer, ipHash } from "@/lib/player";
import { nextReview } from "@/lib/review";

export const maxDuration = 60;

const Body = z.object({
  problem: z.string().max(60),
  language: z.enum(["JAVASCRIPT", "PYTHON"]),
  code: z.string().min(1).max(20_000),
});

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const LIMITS = { perMinute: 6, guestPerDay: 25, memberPerDay: 100, addressPerDay: 150 };

const refuse = (status: number, message: string) => NextResponse.json({ message }, { status });

export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return refuse(400, "Send some code, up to 20,000 characters.");
  const { language, code } = body.data;
  const problem = findProblem(body.data.problem);
  if (!problem) return refuse(404, "This problem doesn't exist.");

  const [player, address] = await Promise.all([ensurePlayer(), ipHash()]);
  const now = new Date();
  const since = (ms: number) => ({ gte: new Date(now.getTime() - ms) });
  const [minute, day, fromAddress] = await Promise.all([
    db.submission.count({ where: { playerId: player.id, createdAt: since(MINUTE) } }),
    db.submission.count({ where: { playerId: player.id, createdAt: since(DAY) } }),
    db.submission.count({ where: { ipHash: address, createdAt: since(DAY) } }),
  ]);
  if (minute >= LIMITS.perMinute) return refuse(429, "That's a lot of tries in one minute. Wait a moment, then submit again.");
  if (!player.clerkId && day >= LIMITS.guestPerDay) return refuse(429, "You've used today's guest submissions. Sign in to get more.");
  if (day >= LIMITS.memberPerDay || fromAddress >= LIMITS.addressPerDay) return refuse(429, "You've reached today's limit. Run still works.");

  const judged = await judge(problem, language, code);
  if (!judged.ok) return refuse(503, judged.message);
  const { result } = judged;

  const review = await db.$transaction(async (tx) => {
    await tx.submission.create({
      data: { ...result, firstFail: result.firstFail ?? Prisma.DbNull, playerId: player.id, problem: problem.slug, language, code, ipHash: address },
    });
    const key = { playerId: player.id, problem: problem.slug };
    const current = await tx.review.findUnique({ where: { playerId_problem: key } });
    const accepted = result.verdict === "ACCEPTED";
    const next = nextReview(current, accepted, now);
    if (!next) return current;
    const data = accepted ? { ...next, solvedAt: now } : next;
    return tx.review.upsert({ where: { playerId_problem: key }, create: { ...key, ...data }, update: data });
  });

  return NextResponse.json({ ...result, dueAt: review?.dueAt ?? null, guest: !player.clerkId });
}

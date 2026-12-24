import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import { cookies, headers } from "next/headers";
import { db } from "./db";

const COOKIE = "arena_guest";
export const clerkOn = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);

const sha = (text: string) => createHash("sha256").update(text).digest("hex");

async function clerkId() {
  return clerkOn ? (await auth()).userId : null;
}

/** Reads who is here without creating anything. Safe to call while a page renders. */
export async function currentPlayer() {
  const id = await clerkId();
  if (id) return db.player.findUnique({ where: { clerkId: id } });
  const key = (await cookies()).get(COOKIE)?.value;
  return key ? db.player.findUnique({ where: { guestKey: sha(key) } }) : null;
}

/** Finds or creates the player. Only for route handlers, because it may set a cookie. */
export async function ensurePlayer() {
  const jar = await cookies();
  const id = await clerkId();
  if (id) {
    const player = await db.player.upsert({ where: { clerkId: id }, create: { clerkId: id }, update: {} });
    const key = jar.get(COOKIE)?.value;
    if (key) {
      await joinGuest(sha(key), player.id);
      jar.delete(COOKIE);
    }
    return player;
  }
  const key = jar.get(COOKIE)?.value;
  const guest = key && (await db.player.findUnique({ where: { guestKey: sha(key) } }));
  if (guest) return guest;
  const fresh = randomBytes(24).toString("base64url");
  const player = await db.player.create({ data: { guestKey: sha(fresh) } });
  jar.set(COOKIE, fresh, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 90 });
  return player;
}

/** Moves everything a guest did into the account they just signed in to. */
async function joinGuest(guestKey: string, playerId: string) {
  await db.$transaction(async (tx) => {
    const guest = await tx.player.findUnique({ where: { guestKey }, include: { reviews: true } });
    if (!guest || guest.id === playerId) return;
    await tx.submission.updateMany({ where: { playerId: guest.id }, data: { playerId } });
    // When both have the same problem, the account's own schedule wins.
    await tx.review.createMany({ data: guest.reviews.map((r) => ({ ...r, playerId })), skipDuplicates: true });
    await tx.player.delete({ where: { id: guest.id } });
  });
}

/** The visitor's address, scrambled so we can count tries without storing it. */
export async function ipHash() {
  const list = await headers();
  const ip = list.get("x-real-ip") ?? list.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return sha(`${process.env.IP_SALT ?? ""}:${ip}`).slice(0, 32);
}

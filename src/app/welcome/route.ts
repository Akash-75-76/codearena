import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { ensurePlayer } from "@/lib/player";

/** Clerk sends people here after they sign in, so their guest work is moved before they see a page. */
export async function GET(request: NextRequest) {
  await ensurePlayer();
  const next = request.nextUrl.searchParams.get("next") ?? "/problems";
  // Only paths on this site. "//other.com" would leave it.
  redirect(/^\/(?![/\\])/.test(next) ? next : "/problems");
}

import type { Metadata } from "next";
import Link from "next/link";
import { Attempts } from "@/components/Attempts";
import { problems } from "@/content/problems";
import { db } from "@/lib/db";
import { currentPlayer } from "@/lib/player";

export const metadata: Metadata = { title: "History" };

export default async function Page() {
  const player = await currentPlayer();
  const tries = player ? await db.submission.findMany({ where: { playerId: player.id }, orderBy: { createdAt: "desc" }, take: 50 }) : [];
  return (
    <main className="page">
      <h1>History</h1>
      {tries.length ? (
        <>
          <p className="lead">Your last {tries.length === 1 ? "submission" : `${tries.length} submissions`}. Open one to see the code.</p>
          <Attempts tries={tries} titles={new Map(problems.map((p) => [p.slug, p.title]))} />
        </>
      ) : (
        <p className="lead">Your submissions will be listed here. <Link href="/problems">Pick a problem</Link> to start.</p>
      )}
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { findProblem } from "@/content/problems";
import { db } from "@/lib/db";
import { currentPlayer } from "@/lib/player";
import { GAPS } from "@/lib/review";

export const metadata: Metadata = { title: "Review" };

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" });

export default async function Page() {
  const player = await currentPlayer();
  const now = new Date();
  const reviews = player ? await db.review.findMany({ where: { playerId: player.id }, orderBy: { dueAt: "asc" } }) : [];
  const due = reviews.filter((r) => r.dueAt <= now);
  const later = reviews.filter((r) => r.dueAt > now);

  const row = (r: (typeof reviews)[number]) => {
    const problem = findProblem(r.problem);
    if (!problem) return null;
    return (
      <li key={r.problem}>
        <span className="bib">{problem.number}</span>
        <div><Link href={`/problems/${problem.slug}`}>{problem.title}</Link><p>{problem.brief}</p></div>
        <span className="steps" role="img" aria-label={`Review step ${r.stage + 1} of ${GAPS.length}`}>
          {GAPS.map((gap, i) => <i key={gap} className={i <= r.stage ? "on" : ""}>{gap}</i>)}
        </span>
        <span className="state">{r.dueAt <= now ? "Today" : day.format(r.dueAt)}</span>
      </li>
    );
  };

  return (
    <main className="page">
      <h1>Review</h1>
      {reviews.length === 0 ? (
        <p className="lead">Solve a problem and it comes back here a day later. <Link href="/problems">Pick a problem</Link></p>
      ) : (
        <>
          <p className="lead">
            {due.length ? `${due.length === 1 ? "One problem is" : `${due.length} problems are`} ready to solve again.` : "Nothing to review today."}{" "}
            The gaps grow from {GAPS[0]} day to {GAPS.at(-1)} days. If you fail a review, the problem starts again from one day.
          </p>
          {due.length > 0 && <ul className="list">{due.map(row)}</ul>}
          {later.length > 0 && (<><h2>Later</h2><ul className="list">{later.map(row)}</ul></>)}
        </>
      )}
    </main>
  );
}

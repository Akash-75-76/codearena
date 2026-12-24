import type { Metadata } from "next";
import Link from "next/link";
import { Track } from "@/components/Track";
import { problems, testsFor } from "@/content/problems";
import type { Level } from "@/content/types";
import { db } from "@/lib/db";
import { currentPlayer } from "@/lib/player";

export const metadata: Metadata = { title: "Problems" };

const LEVELS: Level[] = ["Easy", "Medium", "Hard"];

export default async function Page({ searchParams }: { searchParams: Promise<{ level?: string }> }) {
  const { level } = await searchParams;
  const player = await currentPlayer();
  const best = new Map(
    player
      ? (await db.submission.groupBy({ by: ["problem"], where: { playerId: player.id }, _max: { passed: true } })).map((r) => [r.problem, r._max.passed ?? 0])
      : [],
  );
  const shown = problems.filter((p) => !LEVELS.includes(level as Level) || p.level === level);
  const solved = problems.filter((p) => best.get(p.slug) === testsFor(p).length).length;

  return (
    <main className="page">
      <h1>Problems</h1>
      <p className="lead">{solved ? `You solved ${solved} of ${problems.length}.` : "Pick one. You don't need an account."}</p>
      <nav className="filter" aria-label="Level">
        <Link href="/problems" aria-current={shown.length === problems.length ? "true" : undefined}>All</Link>
        {LEVELS.map((l) => (
          <Link key={l} href={`/problems?level=${l}`} aria-current={level === l ? "true" : undefined}>{l}</Link>
        ))}
      </nav>
      <ul className="list">
        {shown.map((p) => {
          const total = testsFor(p).length;
          const passed = best.get(p.slug);
          return (
            <li key={p.slug}>
              <span className="bib">{p.number}</span>
              <div>
                <Link href={`/problems/${p.slug}`}>{p.title}</Link>
                <p>{p.brief}</p>
              </div>
              <span className="kind">{p.topic}</span>
              <span className={`level ${p.level.toLowerCase()}`}>{p.level}</span>
              <span className={passed === undefined ? "state empty" : "state"}>
                {passed === undefined ? "Not tried" : <Track passed={passed} total={total} label={`Best try: ${passed} of ${total} tests`} />}
              </span>
            </li>
          );
        })}
      </ul>
    </main>
  );
}

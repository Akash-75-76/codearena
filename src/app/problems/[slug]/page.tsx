import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Attempts } from "@/components/Attempts";
import { Words } from "@/components/words";
import { Workspace } from "@/components/Workspace";
import { findProblem, toPublic } from "@/content/problems";
import { db } from "@/lib/db";
import { short } from "@/lib/judge/compare";
import { clerkOn, currentPlayer } from "@/lib/player";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const problem = findProblem((await params).slug);
  return problem ? { title: problem.title, description: problem.brief } : {};
}

export default async function Page({ params }: Props) {
  const found = findProblem((await params).slug);
  if (!found) notFound();
  const problem = toPublic(found);
  const player = await currentPlayer();
  const tries = player
    ? await db.submission.findMany({ where: { playerId: player.id, problem: problem.slug }, orderBy: { createdAt: "desc" }, take: 10 })
    : [];

  return (
    <main className="solve">
      <article className="story">
        <h1><span className="bib">{problem.number}</span>{problem.title}</h1>
        <p className="facts"><span className={`level ${problem.level.toLowerCase()}`}>{problem.level}</span> {problem.topic}</p>
        {problem.story.map((text) => <p key={text}><Words>{text}</Words></p>)}
        <h2>Examples</h2>
        {problem.samples.map((sample, i) => (
          <div className="sample" key={i}>
            <dl>
              {problem.params.map((p, j) => (
                <div key={p.name}><dt>{p.name}</dt><dd><code>{short(sample.input[j]!)}</code></dd></div>
              ))}
              <div><dt>Return</dt><dd><code>{short(sample.expected)}</code></dd></div>
            </dl>
            {sample.why && <p><Words>{sample.why}</Words></p>}
          </div>
        ))}
        <h2>Limits</h2>
        <ul>{problem.limits.map((l) => <li key={l}><Words>{l}</Words></li>)}</ul>
        <details><summary>Show a hint</summary><p><Words>{problem.hint}</Words></p></details>
        {tries.length > 0 && (<><h2>Your last tries</h2><Attempts tries={tries} /></>)}
      </article>
      <Workspace key={problem.slug} problem={problem} canSignIn={clerkOn} />
    </main>
  );
}

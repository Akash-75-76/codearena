import Link from "next/link";
import { Words } from "@/components/words";
import { Workspace } from "@/components/Workspace";
import { findProblem, problems, toPublic } from "@/content/problems";

export default function Home() {
  const first = toPublic(findProblem("next-bus")!);
  return (
    <main>
      <section className="hero">
        <div className="hero-text">
          <h1>Solve it today. Solve it again next week.</h1>
          <p>
            {problems.length} coding problems, checked in seconds. Each one you solve comes back for review, first after a day,
            then after longer and longer gaps, so you still know it on interview day.
          </p>
          <Link className="button light" href="/problems">See all problems</Link>
        </div>
        <div className="hero-try">
          <h2>{first.title}</h2>
          {first.story.map((text) => <p key={text}><Words>{text}</Words></p>)}
          <Workspace problem={first} canSignIn={false} submit={false} />
        </div>
      </section>
    </main>
  );
}

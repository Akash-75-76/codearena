import type { Submission } from "@/generated/prisma/client";
import { Track } from "./Track";
import { LANGUAGE, VERDICT } from "./words";

const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

export function Attempts({ tries, titles }: { tries: Submission[]; titles?: Map<string, string> }) {
  return (
    <ul className="tries">
      {tries.map((t) => (
        <li key={t.id}>
          <details>
            <summary>
              {titles && <b>{titles.get(t.problem) ?? t.problem}</b>}
              <span className={t.verdict === "ACCEPTED" ? "good" : "wrong"}>{VERDICT[t.verdict]}</span>
              <Track passed={t.passed} total={t.total} />
              <span className="meta">{LANGUAGE[t.language]}, <time dateTime={t.createdAt.toISOString()}>{when.format(t.createdAt)}</time></span>
            </summary>
            <pre>{t.code}</pre>
          </details>
        </li>
      ))}
    </ul>
  );
}

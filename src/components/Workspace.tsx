"use client";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { PublicProblem } from "@/content/types";
import { same, short, type Result } from "@/lib/judge/compare";
import type { Lang, Report } from "@/lib/judge/program";
import { runInBrowser } from "@/lib/run-in-browser";
import { starter } from "@/lib/starter";
import { Track } from "./Track";
import { LANGUAGE, VERDICT } from "./words";

const Editor = dynamic(() => import("./Editor"), { ssr: false, loading: () => <div className="editor" /> });

type Submitted = Result & { dueAt: string | null; guest: boolean };
type State =
  | { kind: "idle" }
  | { kind: "busy"; text: string }
  | { kind: "run"; report: Report }
  | { kind: "submitted"; result: Submitted }
  | { kind: "problem"; text: string };

type Props = { problem: PublicProblem; canSignIn: boolean; submit?: boolean };

export function Workspace({ problem, canSignIn, submit = true }: Props) {
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("JAVASCRIPT");
  const [code, setCode] = useState(() => starter(problem, "JAVASCRIPT"));
  const [state, setState] = useState<State>({ kind: "idle" });
  const results = useRef<HTMLDivElement>(null);
  const busy = state.kind === "busy";
  const place = (l: Lang) => `arena:${problem.slug}:${l}`;

  const open = (l: Lang) => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(place(l));
      localStorage.setItem("arena:lang", l);
    } catch {}
    setLang(l);
    setCode(saved ?? starter(problem, l));
  };

  useEffect(() => {
    let l: Lang = "JAVASCRIPT";
    try {
      if (localStorage.getItem("arena:lang") === "PYTHON") l = "PYTHON";
    } catch {}
    open(l);
    // Only when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const change = (value: string) => {
    setCode(value);
    try {
      localStorage.setItem(place(lang), value);
    } catch {}
  };

  const show = (next: State) => {
    setState(next);
    // On a phone the results are below the editor. On a wide screen they are already in view.
    if (window.matchMedia("(max-width: 900px)").matches) {
      requestAnimationFrame(() => results.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    }
  };

  async function run() {
    if (busy) return;
    show({ kind: "busy", text: "Running the examples…" });
    const fn = lang === "PYTHON" ? problem.fn.py : problem.fn.js;
    const report = await runInBrowser(lang, code, fn, problem.samples.map((s) => s.input), () =>
      setState({ kind: "busy", text: "Loading Python into your browser. This is about 10 MB and happens once." }),
    );
    show({ kind: "run", report });
  }

  async function send() {
    if (busy) return;
    show({ kind: "busy", text: "Judging your solution…" });
    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ problem: problem.slug, language: lang, code }),
      });
      const body = await response.json();
      if (!response.ok) return show({ kind: "problem", text: body.message ?? "The site had a problem. Submit again." });
      show({ kind: "submitted", result: body });
      router.refresh();
    } catch {
      show({ kind: "problem", text: "Your solution didn't reach the site. Check your connection and submit again." });
    }
  }

  return (
    <section className="work" aria-label="Your solution">
      <div className="work-bar">
        <div className="langs" role="group" aria-label="Language">
          {(["JAVASCRIPT", "PYTHON"] as const).map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => open(l)} disabled={busy}>
              {LANGUAGE[l]}
            </button>
          ))}
        </div>
        <button type="button" className="quiet" disabled={busy} onClick={() => change(starter(problem, lang))}>
          Start over
        </button>
      </div>
      <Editor value={code} lang={lang} label={`${problem.title} solution`} onChange={change} onRun={run} />
      <div className="work-actions">
        <button type="button" className={submit ? "button plain" : "button"} onClick={run} disabled={busy}>
          Run examples
        </button>
        {submit && (
          <button type="button" className="button" onClick={send} disabled={busy}>
            Submit
          </button>
        )}
        <span className="keys">Ctrl + Enter runs the examples</span>
      </div>
      <div ref={results} className="results" aria-live="polite">
        {state.kind === "busy" && <p className="note">{state.text}</p>}
        {state.kind === "problem" && <p className="note bad">{state.text}</p>}
        {state.kind === "run" && <Lanes problem={problem} report={state.report} submit={submit} />}
        {state.kind === "submitted" && <Outcome result={state.result} canSignIn={canSignIn} slug={problem.slug} />}
      </div>
    </section>
  );
}

/** Every example gets a lane. A correct answer reaches the finish line, a wrong one stops on the way. */
function Lanes({ problem, report, submit }: { problem: PublicProblem; report: Report; submit: boolean }) {
  if (report.fatal) {
    return (
      <>
        <h3>Your code didn&apos;t run</h3>
        <pre className="error">{report.fatal}</pre>
        <Printed log={report.log} />
      </>
    );
  }
  const lanes = problem.samples.map((sample, i) => {
    const got = report.cases[i];
    if (!got) return { sample, ok: false, text: "Not reached" };
    if ("error" in got) return { sample, ok: false, text: got.error };
    return { sample, ok: same(got.value, sample.expected), text: short(got.value, 120) };
  });
  const passed = lanes.filter((l) => l.ok).length;
  return (
    <>
      <h3>
        {passed === lanes.length
          ? submit ? "All examples pass. Submit to try the hidden tests." : "All examples pass."
          : `${passed} of ${lanes.length} examples pass`}
      </h3>
      <ol className="lanes">
        {lanes.map(({ sample, ok, text }, i) => (
          <li key={i} className={ok ? "ok" : "bad"}>
            <span className="lane-run"><i style={{ animationDelay: `${i * 90}ms` }} /></span>
            <dl>
              <div><dt>Input</dt><dd><code>{sample.input.map((x) => short(x, 120)).join(", ")}</code></dd></div>
              <div><dt>Expected</dt><dd><code>{short(sample.expected, 120)}</code></dd></div>
              <div><dt>Yours</dt><dd><code>{text}</code></dd></div>
            </dl>
          </li>
        ))}
      </ol>
      <Printed log={report.log} />
    </>
  );
}

function Printed({ log }: { log: string }) {
  if (!log) return null;
  return (
    <>
      <h4>Printed by your code</h4>
      <pre>{log}</pre>
    </>
  );
}

function Outcome({ result, canSignIn, slug }: { result: Submitted; canSignIn: boolean; slug: string }) {
  const { verdict, passed, total, firstFail, runtimeMs, dueAt, guest } = result;
  const good = verdict === "ACCEPTED";
  return (
    <>
      <h3 className={good ? "good" : "wrong"}>{VERDICT[verdict]}</h3>
      <Track passed={passed} total={total} />
      <p className="note">
        {good ? `All ${total} tests passed in ${runtimeMs} ms.` : `${passed} of ${total} tests passed.`}{" "}
        {good && dueAt && `This problem comes back on ${new Date(dueAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}.`}
      </p>
      {firstFail && (
        <dl className="fail">
          {firstFail.error && <div><dt>Problem</dt><dd><code>{firstFail.error}</code></dd></div>}
          {firstFail.input !== undefined && <div><dt>Input</dt><dd><code>{firstFail.input}</code></dd></div>}
          {firstFail.expected !== undefined && <div><dt>Expected</dt><dd><code>{firstFail.expected}</code></dd></div>}
          {firstFail.actual !== undefined && <div><dt>Yours</dt><dd><code>{firstFail.actual}</code></dd></div>}
        </dl>
      )}
      {good && guest && canSignIn && (
        <p className="note">
          You&apos;re a guest on this browser.{" "}
          <a href={`/sign-in?next=/problems/${slug}`}>Sign in to keep your progress</a>
        </p>
      )}
    </>
  );
}

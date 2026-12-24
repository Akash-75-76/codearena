import "server-only";
import { randomUUID } from "node:crypto";
import { testsFor } from "@/content/problems";
import type { Problem } from "@/content/types";
import { grade, type Result } from "./compare";
import { buildProgram, readReport, type Lang } from "./program";
import { pythonReady, runPython } from "./python";
import { runQuickJs } from "./quickjs";

export type Judged = { ok: true; result: Result } | { ok: false; message: string };

/** JavaScript runs in our own sandbox. Python needs a whole machine, so it gets a small one that is deleted after the run. */
export async function judge(problem: Problem, lang: Lang, code: string): Promise<Judged> {
  const tests = testsFor(problem);
  const marker = `@${randomUUID()}@`;
  const fn = lang === "JAVASCRIPT" ? problem.fn.js : problem.fn.py;
  const program = buildProgram(lang, code, fn, tests.map((t) => t.input), marker);

  if (lang === "PYTHON" && !pythonReady()) {
    return { ok: false, message: "Python can't be submitted on this site yet. Run still works, or submit in JavaScript." };
  }

  let run;
  try {
    run = lang === "JAVASCRIPT" ? await runQuickJs(program) : await runPython(program);
  } catch (error) {
    console.error("judge failed", error);
    return { ok: false, message: "The judge didn't answer. This try wasn't counted, so please submit again." };
  }

  if ("full" in run) {
    return { ok: false, message: "Today's Python submissions are used up on this free site. Run still works, or submit in JavaScript." };
  }
  const total = tests.length;
  if ("timeout" in run) {
    return { ok: true, result: { verdict: "TIME_LIMIT", passed: 0, total, runtimeMs: 0, firstFail: { test: 1, error: "Your code ran out of time. Look for a loop that never ends, or a faster way to solve it." } } };
  }
  if ("error" in run) {
    return { ok: true, result: { verdict: "RUNTIME_ERROR", passed: 0, total, runtimeMs: 0, firstFail: { test: 1, error: run.error } } };
  }
  const report = readReport(run.output, marker);
  if (!report || !Array.isArray(report.cases)) {
    return { ok: true, result: { verdict: "RUNTIME_ERROR", passed: 0, total, runtimeMs: 0, firstFail: { test: 1, error: "The program ended before it finished the tests." } } };
  }
  return { ok: true, result: grade(report, tests) };
}

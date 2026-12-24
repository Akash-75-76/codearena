import type { Json } from "@/content/types";
import type { Report } from "./program";

export type Verdict = "ACCEPTED" | "WRONG_ANSWER" | "RUNTIME_ERROR" | "TIME_LIMIT";
export type FirstFail = { test: number; input?: string; expected?: string; actual?: string; error?: string };
export type Result = { verdict: Verdict; passed: number; total: number; runtimeMs: number; firstFail: FirstFail | null };

export function same(a: Json, b: Json): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]!));
  return false;
}

/** Hidden tests can have thousands of numbers. Show enough to understand the mistake. */
export function short(value: Json, max = 300) {
  const text = JSON.stringify(value) ?? "nothing";
  return text.length > max ? `${text.slice(0, max)}… (${text.length.toLocaleString("en-US")} characters)` : text;
}

export function grade(report: Report, tests: { input: Json[]; expected: Json }[]): Result {
  const total = tests.length;
  const base = { total, runtimeMs: Math.max(0, Math.round(Number(report.ms) || 0)) };
  if (report.fatal) return { ...base, verdict: "RUNTIME_ERROR", passed: 0, firstFail: { test: 1, error: report.fatal.slice(0, 600) } };

  for (const [i, test] of tests.entries()) {
    const got = report.cases[i];
    const at = { test: i + 1, input: test.input.map((x) => short(x)).join(", "), expected: short(test.expected) };
    if (!got) return { ...base, verdict: "RUNTIME_ERROR", passed: i, firstFail: { ...at, error: "The program stopped before this test." } };
    if ("error" in got) return { ...base, verdict: "RUNTIME_ERROR", passed: i, firstFail: { ...at, error: String(got.error).slice(0, 600) } };
    if (!same(got.value, test.expected)) return { ...base, verdict: "WRONG_ANSWER", passed: i, firstFail: { ...at, actual: short(got.value) } };
  }
  return { ...base, verdict: "ACCEPTED", passed: total, firstFail: null };
}

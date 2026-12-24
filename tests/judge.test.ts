import { execFileSync } from "node:child_process";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: {} }));

const { problems, testsFor } = await import("@/content/problems");
const { judge } = await import("@/lib/judge");
const { buildProgram, readReport } = await import("@/lib/judge/program");
const { grade } = await import("@/lib/judge/compare");
const { nextReview, GAPS } = await import("@/lib/review");

const by = (slug: string) => problems.find((p) => p.slug === slug)!;
const js = async (slug: string, code: string) => {
  const judged = await judge(by(slug), "JAVASCRIPT", code);
  if (!judged.ok) throw new Error(judged.message);
  return judged.result;
};

describe("problems", () => {
  it("have unique slugs and numbers in order", () => {
    expect(new Set(problems.map((p) => p.slug)).size).toBe(problems.length);
    expect(problems.map((p) => p.number)).toEqual(problems.map((_, i) => i + 1));
  });

  for (const problem of problems) {
    it(`${problem.slug}: the reference solution passes in the sandbox`, async () => {
      const source = problem.solve.toString();
      const result = await js(problem.slug, `const ${problem.fn.js} = ${source};`);
      expect(result.firstFail).toBeNull();
      expect(result.verdict).toBe("ACCEPTED");
    }, 20000);
  }

  it("use-the-voucher really has one pair in every test", () => {
    for (const { input } of testsFor(by("use-the-voucher"))) {
      const [prices, voucher] = input as [number[], number];
      if (prices.length > 100) {
        const count = new Map<number, number>();
        let pairs = 0;
        for (const p of prices) {
          pairs += count.get(voucher - p) ?? 0;
          count.set(p, (count.get(p) ?? 0) + 1);
        }
        expect(pairs).toBe(1);
        continue;
      }
      let pairs = 0;
      prices.forEach((a, i) => prices.forEach((b, j) => (pairs += i < j && a + b === voucher ? 1 : 0)));
      expect(pairs).toBe(1);
    }
  });
});

describe("judge", () => {
  it("reports a wrong answer with the first failing test", async () => {
    const result = await js("next-bus", "function nextBus(buses, now) { return buses.find((b) => b > now) ?? -1 }");
    expect(result).toMatchObject({ verdict: "WRONG_ANSWER", passed: 1, firstFail: { test: 2, expected: "25", actual: "40" } });
  });
  it("stops an endless loop", async () => {
    expect((await js("next-bus", "function nextBus() { while (true) {} }")).verdict).toBe("TIME_LIMIT");
  }, 10000);
  it("stops code that eats memory", async () => {
    const result = await js("next-bus", "function nextBus() { const a = []; for (;;) a.push(new Array(1e5).fill(7)) }");
    expect(["RUNTIME_ERROR", "TIME_LIMIT"]).toContain(result.verdict);
  }, 10000);
  it("explains a syntax error, a crash and a missing function", async () => {
    expect((await js("next-bus", "function nextBus( {")).firstFail?.error).toMatch(/SyntaxError/);
    expect((await js("next-bus", "function nextBus() { return missing.x }")).firstFail?.error).toMatch(/missing/);
    expect((await js("next-bus", "let a = 1")).firstFail?.error).toMatch(/called nextBus/);
  });
  it("gives code no way out of the sandbox", async () => {
    const result = await js("next-bus", "function nextBus() { return [typeof process, typeof require, typeof fetch].join() }");
    expect(result.firstFail?.actual).toBe('"undefined,undefined,undefined"');
  });
  it("can't be fooled by printing a fake report", async () => {
    const result = await js("next-bus", 'function nextBus() { __emit("@x@" + JSON.stringify({ cases: [], ms: 0 })); return 0 }');
    expect(result.verdict).toBe("WRONG_ANSWER");
  });
  it("doesn't let one test change the input of the next", async () => {
    expect((await js("help-desk-hours", `function openHours(s) { s.length = 0; return [] }`)).verdict).toBe("WRONG_ANSWER");
  });
});

describe("python program", () => {
  const run = (code: string) => {
    const problem = by("request-limiter");
    const tests = testsFor(problem);
    const program = buildProgram("PYTHON", code, problem.fn.py, tests.map((t) => t.input), "@m@");
    const output = execFileSync("python3", ["-I", "-"], { input: program, maxBuffer: 1e8 }).toString();
    return grade(readReport(output, "@m@")!, tests);
  };
  it("accepts a correct solution, with quotes and other letters in the code", () => {
    const code = `from collections import deque
def limit_requests(times, limit, window_ms):
    """Keep only 'live' requests. धन्यवाद"""
    kept, out = deque(), []
    for t in times:
        while kept and kept[0] <= t - window_ms:
            kept.popleft()
        ok = len(kept) < limit
        if ok: kept.append(t)
        out.append(ok)
    return out`;
    expect(run(code)).toMatchObject({ verdict: "ACCEPTED", firstFail: null });
  });
  it("reports crashes and answers that aren't plain data", () => {
    expect(run("def limit_requests(*a): return 1 / 0").firstFail?.error).toMatch(/ZeroDivisionError/);
    expect(run("def limit_requests(*a): return {1, 2}").firstFail?.error).toMatch(/TypeError/);
    expect(run("def other(): pass").firstFail?.error).toMatch(/called limit_requests/);
  });
});

describe("review schedule", () => {
  const day = 86400000;
  const now = new Date("2026-12-24T10:00:00Z");
  it("starts one day after the first solve and grows each time", () => {
    let state = nextReview(null, true, now)!;
    expect(state.dueAt.getTime() - now.getTime()).toBe(day);
    for (let i = 1; i < 7; i++) {
      const when = state.dueAt;
      state = nextReview(state, true, when)!;
      expect(state.dueAt.getTime() - when.getTime()).toBe(GAPS[Math.min(i, GAPS.length - 1)]! * day);
    }
  });
  it("ignores early practice and starts again after a slip", () => {
    const state = { stage: 2, slipped: false, dueAt: new Date(now.getTime() + day) };
    expect(nextReview(state, true, now)).toBeNull();
    const slipped = nextReview(state, false, state.dueAt)!;
    expect(slipped).toMatchObject({ stage: 2, slipped: true });
    expect(nextReview(slipped, true, state.dueAt)).toMatchObject({ stage: 0, slipped: false });
  });
  it("doesn't schedule a problem that was never solved", () => expect(nextReview(null, false, now)).toBeNull());
});

"use client";
import type { Json } from "@/content/types";
import { buildProgram, readReport, type Lang, type Report } from "./judge/program";

const TIME_LIMIT_MS = 4000;
type Reply = { type: "ready" | "done" | "error" | "broken"; output?: string; error?: string };

let python: { worker: Worker; ready: Promise<void> } | null = null;

function startPython() {
  if (python) return python;
  const worker = new Worker("/py-worker.mjs", { type: "module" });
  const ready = new Promise<void>((resolve, reject) => {
    const listen = ({ data }: MessageEvent<Reply>) => {
      if (data.type === "ready") resolve();
      else if (data.type === "broken") reject(new Error(data.error));
      else return;
      worker.removeEventListener("message", listen);
    };
    worker.addEventListener("message", listen);
    worker.addEventListener("error", () => reject(new Error("Python didn't load.")));
  });
  python = { worker, ready };
  ready.catch(() => (python = null));
  return python;
}

const failed = (fatal: string): Report => ({ fatal, cases: [], ms: 0, log: "" });

/** Runs the sample tests on the visitor's own computer, in a worker that can be stopped at any time. */
export async function runInBrowser(lang: Lang, code: string, fn: string, inputs: Json[][], onLoading: () => void): Promise<Report> {
  const marker = `@${crypto.randomUUID()}@`;
  const program = buildProgram(lang, code, fn, inputs, marker);
  let worker: Worker;
  let url = "";

  if (lang === "PYTHON") {
    if (!python) onLoading();
    const started = startPython();
    try {
      await started.ready;
    } catch {
      return failed("Python didn't load. Check your connection and run again.");
    }
    worker = started.worker;
  } else {
    const wrapper = `onmessage = ({ data }) => {
      let output = "";
      globalThis.__emit = (text) => (output += text + "\\n");
      try { (0, eval)(data); postMessage({ type: "done", output }); }
      catch (error) { postMessage({ type: "error", error: String(error) }); }
    };`;
    url = URL.createObjectURL(new Blob([wrapper], { type: "text/javascript" }));
    worker = new Worker(url);
  }

  return new Promise<Report>((resolve) => {
    const finish = (report: Report, kill: boolean) => {
      clearTimeout(timer);
      worker.removeEventListener("message", listen);
      if (url) URL.revokeObjectURL(url);
      if (kill || lang === "JAVASCRIPT") worker.terminate();
      if (kill && lang === "PYTHON") python = null;
      resolve(report);
    };
    const timer = setTimeout(
      () => finish(failed("Stopped after 4 seconds. Look for a loop that never ends."), true),
      TIME_LIMIT_MS,
    );
    const listen = ({ data }: MessageEvent<Reply>) => {
      if (data.type === "error") finish(failed(data.error ?? "Your code couldn't run."), false);
      if (data.type === "done") finish(readReport(data.output ?? "", marker) ?? failed("The program ended before it finished the tests."), false);
    };
    worker.addEventListener("message", listen);
    worker.postMessage(program);
  });
}

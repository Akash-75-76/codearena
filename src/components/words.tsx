import type { ReactNode } from "react";

/** Turns `text` in backticks into code. */
export function Words({ children }: { children: string }): ReactNode {
  return children.split("`").map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));
}

export const VERDICT = {
  ACCEPTED: "Accepted",
  WRONG_ANSWER: "Wrong answer",
  RUNTIME_ERROR: "Error",
  TIME_LIMIT: "Too slow",
} as const;

export const LANGUAGE = { JAVASCRIPT: "JavaScript", PYTHON: "Python" } as const;

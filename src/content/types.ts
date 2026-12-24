export type Level = "Easy" | "Medium" | "Hard";
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

/** What the browser is allowed to see. */
export type PublicProblem = {
  number: number;
  slug: string;
  title: string;
  level: Level;
  topic: string;
  /** One line for lists. */
  brief: string;
  /** Paragraphs. Text inside backticks is shown as code. */
  story: string[];
  limits: string[];
  hint: string;
  fn: { js: string; py: string };
  params: { name: string; type: string; note: string }[];
  returns: string;
  samples: { input: Json[]; expected: Json; why?: string }[];
};

/** The full problem. It has the solution and hidden tests, so only server code may import it. */
export type Problem = Omit<PublicProblem, "samples"> & {
  samples: { input: Json[]; why?: string }[];
  hidden: () => Json[][];
  // The arguments differ for every problem and the tests check them.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  solve: (...args: any[]) => Json;
};

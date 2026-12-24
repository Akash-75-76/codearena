import type { PublicProblem } from "@/content/types";
import type { Lang } from "./judge/program";

const PY: Record<string, string> = {
  number: "int", string: "str", "number[]": "list[int]", "string[]": "list[str]", "number[][]": "list[list[int]]", "boolean[]": "list[bool]",
};
const snake = (name: string) => name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

export function starter(problem: Pick<PublicProblem, "fn" | "params" | "returns">, lang: Lang) {
  if (lang === "PYTHON") {
    const args = problem.params.map((p) => `${snake(p.name)}: ${PY[p.type] ?? "object"}`).join(", ");
    return `def ${problem.fn.py}(${args}) -> ${PY[problem.returns] ?? "object"}:\n    # Write your solution here\n    pass\n`;
  }
  const docs = problem.params.map((p) => ` * @param {${p.type}} ${p.name}`).join("\n");
  return `/**\n${docs}\n * @returns {${problem.returns}}\n */\nfunction ${problem.fn.js}(${problem.params.map((p) => p.name).join(", ")}) {\n  // Write your solution here\n}\n`;
}

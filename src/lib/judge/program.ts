import type { Json } from "@/content/types";

export type Lang = "JAVASCRIPT" | "PYTHON";

/** What the program reports for each test. `value` is the answer, `error` is what went wrong. */
export type CaseResult = { value: Json } | { error: string };
export type Report = { fatal?: string; cases: CaseResult[]; ms: number; log: string };

/**
 * Wraps the player's code into one program that runs every test and prints a single line:
 * the marker, then a JSON report. The program gets the inputs but never the expected answers,
 * so there is nothing useful to read or print. The server compares the answers itself.
 */
export function buildProgram(lang: Lang, code: string, fn: string, inputs: Json[][], marker: string) {
  return lang === "JAVASCRIPT" ? javascript(code, fn, inputs, marker) : python(code, fn, inputs, marker);
}

function javascript(code: string, fn: string, inputs: Json[][], marker: string) {
  const text = JSON.stringify(JSON.stringify(inputs));
  return `const __log = [];
const __write = globalThis.__emit ?? console.log.bind(console);
globalThis.console = { log: (...parts) => {
  if (__log.length < 200) __log.push(parts.map((p) => typeof p === "string" ? p : JSON.stringify(p)).join(" "));
} };
for (const name of ["error", "warn", "info", "debug"]) console[name] = console.log;
${code}
;(() => {
  const report = { cases: [], ms: 0, log: "" };
  if (typeof ${fn} !== "function") report.fatal = "Your code needs a function called ${fn}.";
  else {
    const begin = Date.now();
    for (const input of JSON.parse(${text})) {
      try {
        const value = ${fn}(...input);
        report.cases.push({ value: value === undefined ? null : value });
      } catch (error) {
        report.cases.push({ error: String(error) });
        break;
      }
    }
    report.ms = Date.now() - begin;
  }
  report.log = __log.join("\\n").slice(0, 4000);
  __write(${JSON.stringify(marker)} + JSON.stringify(report));
})();
`;
}

function python(code: string, fn: string, inputs: Json[][], marker: string) {
  const pack = (value: string) => {
    const bytes = new TextEncoder().encode(value);
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  };
  return `import base64, contextlib, io, json, sys, time
def __main():
    read = lambda text: base64.b64decode(text).decode("utf-8")
    report = {"cases": [], "ms": 0, "log": ""}
    printed = io.StringIO()
    space = {"__name__": "solution"}
    say = lambda error: type(error).__name__ + ": " + str(error)
    with contextlib.redirect_stdout(printed):
        try:
            exec(compile(read("${pack(code)}"), "solution.py", "exec"), space)
            if not callable(space.get("${fn}")):
                report["fatal"] = "Your code needs a function called ${fn}."
        except BaseException as error:
            report["fatal"] = say(error)
        if "fatal" not in report:
            begin = time.time()
            for case in json.loads(read("${pack(JSON.stringify(inputs))}")):
                try:
                    value = space["${fn}"](*case)
                    json.dumps(value)
                    report["cases"].append({"value": value})
                except BaseException as error:
                    report["cases"].append({"error": say(error)})
                    break
            report["ms"] = round((time.time() - begin) * 1000)
    report["log"] = printed.getvalue()[:4000]
    print("${marker}" + json.dumps(report))
__main()
`;
}

/** Finds the report line in everything the program printed. */
export function readReport(output: string, marker: string): Report | null {
  const line = output.split("\n").findLast((l) => l.startsWith(marker));
  if (!line) return null;
  try {
    return JSON.parse(line.slice(marker.length)) as Report;
  } catch {
    return null;
  }
}

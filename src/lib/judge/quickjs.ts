import "server-only";
import { getQuickJS, shouldInterruptAfterDeadline } from "quickjs-emscripten";

const TIME_LIMIT_MS = 3000;

/**
 * Runs JavaScript in QuickJS, a separate engine compiled to WebAssembly.
 * The code inside has no network, no files and no Node APIs, only what we hand to it.
 */
export async function runQuickJs(program: string): Promise<{ output: string } | { timeout: true } | { error: string }> {
  const quickjs = await getQuickJS();
  const runtime = quickjs.newRuntime();
  runtime.setMemoryLimit(128 * 1024 * 1024);
  runtime.setMaxStackSize(512 * 1024);
  const deadline = Date.now() + TIME_LIMIT_MS;
  runtime.setInterruptHandler(shouldInterruptAfterDeadline(deadline));
  const context = runtime.newContext();
  let output = "";
  try {
    const emit = context.newFunction("__emit", (text) => {
      output += `${context.getString(text)}\n`;
    });
    context.setProp(context.global, "__emit", emit);
    emit.dispose();
    const result = context.evalCode(program, "solution.js");
    if (result.error) {
      const error = context.dump(result.error) as { name?: string; message?: string } | string;
      result.error.dispose();
      if (Date.now() >= deadline) return { timeout: true };
      return { error: typeof error === "string" ? error : `${error?.name ?? "Error"}: ${error?.message ?? "unknown"}` };
    }
    result.value.dispose();
    return { output };
  } finally {
    context.dispose();
    runtime.dispose();
  }
}

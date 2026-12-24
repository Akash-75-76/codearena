import "server-only";
import { Sandbox } from "@vercel/sandbox";
import { db } from "@/lib/db";

const RUN_LIMIT_MS = 5000;
// The free plan includes 5,000 sandboxes a month. This limit leaves room for DevForge, which uses the same plan.
const DAILY_LIMIT = Number(process.env.PYTHON_DAILY_LIMIT || 100);

/** On Vercel the sandbox signs in by itself. On a normal computer it needs a token from "vercel env pull". */
export const pythonReady = () => Boolean(process.env.VERCEL || process.env.VERCEL_OIDC_TOKEN);

/** Takes one of today's runs. The database does the check and the count in one step, so two servers can't both take the last one. */
async function takeRun() {
  const day = new Date().toISOString().slice(0, 10);
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "JudgeUsage" ("day", "count") VALUES (${day}, 1)
    ON CONFLICT ("day") DO UPDATE SET "count" = "JudgeUsage"."count" + 1
    WHERE "JudgeUsage"."count" < ${DAILY_LIMIT}
    RETURNING "count"`;
  return rows.length > 0;
}

/** Starts a small virtual machine without internet, runs the program in it once and throws the machine away. */
export async function runPython(program: string): Promise<{ output: string } | { timeout: true } | { error: string } | { full: true }> {
  if (!(await takeRun())) return { full: true };
  const sandbox = await Sandbox.create({
    image: "vercel/sandbox/python:3.14",
    resources: { vcpus: 1 },
    networkPolicy: "deny-all",
    persistent: false,
    timeout: 60_000,
    signal: AbortSignal.timeout(20_000),
  });
  try {
    await sandbox.writeFiles([{ path: "/tmp/main.py", content: Buffer.from(program) }]);
    const begin = Date.now();
    const done = await sandbox.runCommand({
      cmd: "python3",
      args: ["-I", "/tmp/main.py"],
      timeoutMs: RUN_LIMIT_MS,
      signal: AbortSignal.timeout(RUN_LIMIT_MS + 10_000),
    });
    if (done.exitCode === 0) return { output: await done.stdout() };
    if (Date.now() - begin >= RUN_LIMIT_MS) return { timeout: true };
    return { error: (await done.stderr()).slice(-600) || "Python stopped without a message. It may have run out of memory." };
  } finally {
    await sandbox.stop().catch((error) => console.error("sandbox didn't stop", error));
  }
}

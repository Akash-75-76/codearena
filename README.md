# CodeArena

**Live: https://codearena-xi-eight.vercel.app**

Coding problems in JavaScript and Python. The ones you solve come back for review after 1, 3, 7, 21 and 60 days.

You can try it without an account. A guest's work moves to their account when they sign in.

## How a solution is checked

| Step | Where the code runs | Why |
| --- | --- | --- |
| Run examples | In the visitor's browser: a web worker, with Pyodide for Python | Costs nothing and has no limit |
| Submit JavaScript | On the server, inside QuickJS compiled to WebAssembly | No network, files or Node APIs. 3 seconds and 128 MB |
| Submit Python | A Vercel Sandbox: one small virtual machine for each submission | No internet, 5 seconds, deleted after the run |

- The program gets only the inputs. The server compares the answers afterwards, so printing a fake result doesn't help.
- All tests of a submission share one machine, because the free plan includes 5,000 a month. Postgres counts them in one atomic statement, so two servers can't both take the last one.
- Hidden tests and reference solutions are in a server-only module. The build fails if browser code imports it.

## Stack

Next.js 16, TypeScript, PostgreSQL (Neon) with Prisma, Clerk, Vercel Sandbox, QuickJS, Pyodide, CodeMirror, Vitest.

## Run it on your computer

You need Node.js 22 and a free [Neon](https://neon.com) database.

1. Copy `.env.example` to `.env` and fill in `DATABASE_URL` and `IP_SALT`. The other keys can stay empty.
2. `npm install`
3. `npm run db:setup`
4. `npm run dev`, then open http://localhost:3000

On Windows you can open `start.bat` instead of steps 2 to 4.

`npm test` checks the judge: wrong answers, endless loops, memory limits, sandbox escapes and the review schedule.

## Limits

- Python can only be submitted on the deployed site. On your computer, use Run examples.
- Problems are files in `src/content/problems.ts`. There is no admin page.
- Only the first failing test is shown.
- Submissions are limited to 6 a minute, and to 25 a day for guests.

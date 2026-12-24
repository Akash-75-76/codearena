// Python runs in the visitor's browser, so its runtime is served from our own site.
import { cpSync, mkdirSync } from "node:fs";
const files = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];
mkdirSync("public/pyodide", { recursive: true });
for (const file of files) cpSync(`node_modules/pyodide/${file}`, `public/pyodide/${file}`);

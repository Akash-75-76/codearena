import { loadPyodide } from "/pyodide/pyodide.mjs";

let output = "";
const ready = loadPyodide({ indexURL: "/pyodide/", stdout: (line) => (output += line + "\n"), stderr: () => {} });
ready.then(
  () => postMessage({ type: "ready" }),
  (error) => postMessage({ type: "broken", error: String(error) }),
);

onmessage = async ({ data }) => {
  const python = await ready;
  output = "";
  try {
    await python.runPythonAsync(data);
    postMessage({ type: "done", output });
  } catch (error) {
    postMessage({ type: "error", error: String(error).slice(-600) });
  }
};

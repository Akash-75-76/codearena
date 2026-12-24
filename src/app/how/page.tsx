import type { Metadata } from "next";

export const metadata: Metadata = { title: "How it works" };

export default function Page() {
  return (
    <main className="page text">
      <h1>How it works</h1>
      <p className="lead">Running code from strangers is the hard part of a site like this. Here is what happens to yours.</p>
      <h2>Run examples</h2>
      <p>The code runs on your own computer, in a browser worker. Python runs there too, through Pyodide. A worker that takes longer than 4 seconds is stopped. The site&apos;s servers do nothing, so runs are free and have no limit.</p>
      <h2>Submit in JavaScript</h2>
      <p>The server runs your code inside QuickJS, a small JavaScript engine compiled to WebAssembly. Code in there can&apos;t see the network, the files or the server around it. It gets 3 seconds and 128 MB.</p>
      <h2>Submit in Python</h2>
      <p>Python gets its own small virtual machine from Vercel Sandbox, with no internet. It runs your program once, for up to 5 seconds, and is then deleted. The free plan allows 5,000 machines a month, so all tests of one submission share one machine, and the database counts the runs.</p>
      <h2>Checking the answers</h2>
      <p>Your code gets the inputs and nothing else. The expected answers stay on the server, which compares them after your code has finished. Printing &quot;all tests passed&quot; doesn&apos;t help.</p>
      <h2>Guests</h2>
      <p>Your first submission creates a guest player and a private cookie. When you sign in, everything the guest did moves to your account.</p>
    </main>
  );
}

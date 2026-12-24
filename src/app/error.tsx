"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="page">
      <h1>This page didn&apos;t load</h1>
      <p className="lead">The site couldn&apos;t reach its database. Your code is still saved in this browser.</p>
      <button className="button" type="button" onClick={reset}>Load it again</button>
    </main>
  );
}

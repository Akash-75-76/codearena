import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page">
      <h1>This page doesn&apos;t exist</h1>
      <p className="lead">The link may be old. <Link href="/problems">See all problems</Link></p>
    </main>
  );
}

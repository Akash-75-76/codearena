"use client";
import { Show, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";

const pages = [
  ["/problems", "Problems"],
  ["/review", "Review"],
  ["/history", "History"],
  ["/how", "How it works"],
] as const;

export function Header({ canSignIn }: { canSignIn: boolean }) {
  const path = usePathname();
  return (
    <header className="top">
      <Link href="/" className="logo">CodeArena</Link>
      <nav aria-label="Main">
        {pages.map(([href, text]) => (
          <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined}>{text}</Link>
        ))}
      </nav>
      {canSignIn && (
        <div className="who">
          <Show when="signed-in"><UserButton /></Show>
          <Show when="signed-out"><Link href="/sign-in">Sign in</Link></Show>
        </div>
      )}
    </header>
  );
}

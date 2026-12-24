import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/saira";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Header } from "@/components/Header";
import { clerkOn } from "@/lib/player";

export const metadata: Metadata = {
  title: { default: "CodeArena: coding problems that come back", template: "%s | CodeArena" },
  description: "Solve coding problems in JavaScript or Python. The ones you solve come back for review before you forget them.",
};
export const viewport: Viewport = { themeColor: "#2350c8" };

const names = {
  signIn: { start: { title: "Sign in to CodeArena" } },
  signUp: { start: { title: "Create your CodeArena account" } },
};

export default function Layout({ children }: { children: ReactNode }) {
  const page = (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header canSignIn={clerkOn} />
      <div id="main">{children}</div>
      <footer className="foot">
        <span>Built by <a href="https://akash-deshmukh.vercel.app">Akash Deshmukh</a></span>
      </footer>
    </>
  );
  return (
    <html lang="en">
      <body>{clerkOn ? <ClerkProvider localization={names}>{page}</ClerkProvider> : page}</body>
    </html>
  );
}

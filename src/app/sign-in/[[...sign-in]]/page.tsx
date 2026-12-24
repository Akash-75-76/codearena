import { SignIn } from "@clerk/nextjs";
import { notFound } from "next/navigation";
import { clerkOn } from "@/lib/player";

export const metadata = { title: "Sign in" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (!clerkOn) notFound();
  const next = `/welcome?next=${encodeURIComponent((await searchParams).next ?? "/problems")}`;
  return (
    <main className="page middle">
      <SignIn forceRedirectUrl={next} signUpForceRedirectUrl={next} signUpUrl="/sign-up" />
    </main>
  );
}

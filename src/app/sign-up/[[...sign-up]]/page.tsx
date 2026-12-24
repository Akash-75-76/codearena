import { SignUp } from "@clerk/nextjs";
import { notFound } from "next/navigation";
import { clerkOn } from "@/lib/player";

export const metadata = { title: "Create an account" };

export default function Page() {
  if (!clerkOn) notFound();
  return (
    <main className="page middle">
      <SignUp forceRedirectUrl="/welcome" signInUrl="/sign-in" />
    </main>
  );
}

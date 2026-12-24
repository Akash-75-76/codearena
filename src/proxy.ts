import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const on = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY;

// Every page is public. Clerk only needs to read who is signed in.
export default on ? clerkMiddleware() : () => NextResponse.next();

export const config = { matcher: ["/((?!_next|pyodide|.*\\.[\\w]+$).*)", "/(api)(.*)"] };

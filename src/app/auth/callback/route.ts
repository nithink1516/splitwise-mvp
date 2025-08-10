import { NextResponse } from "next/server";

// Supabase email magic link will redirect back here if configured with this URL.
// We simply forward to dashboard; session is handled client-side by AuthProvider.
export async function GET() {
  return NextResponse.redirect(new URL("/dashboard", process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"));
}



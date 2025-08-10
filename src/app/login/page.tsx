"use client";

import { useState } from "react";
import { getSupabaseClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const supabase = getSupabaseClient();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleMagicLink() {
    if (!supabase) {
      setMessage("Supabase is not configured. Add env vars in .env.local");
      return;
    }
    setLoading(true);
    setMessage(null);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setLoading(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    setMessage("Check your email for a login link.");
  }

  async function handleAnon() {
    if (!supabase) {
      router.push("/dashboard");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInAnonymously();
    setLoading(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    router.push("/dashboard");
  }

  return (
    <main className="max-w-md mx-auto px-4 py-10 space-y-6">
      <h1 className="text-xl font-semibold">Log in</h1>

      <div className="space-y-2">
        <label className="block text-sm">Email</label>
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          placeholder="you@example.com"
          className="w-full rounded border px-3 py-2 border-black/15 dark:border-white/20 bg-transparent"
        />
        <button
          onClick={handleMagicLink}
          disabled={loading || !email}
          className="rounded bg-foreground text-background px-3 py-1.5 text-sm disabled:opacity-60"
        >
          Send magic link
        </button>
      </div>

      <div className="pt-2">
        <button
          onClick={handleAnon}
          disabled={loading}
          className="rounded border px-3 py-1.5 text-sm border-black/15 dark:border-white/20"
        >
          Continue as guest
        </button>
      </div>

      {message && (
        <p className="text-sm text-black/70 dark:text-white/70">{message}</p>
      )}
    </main>
  );
}



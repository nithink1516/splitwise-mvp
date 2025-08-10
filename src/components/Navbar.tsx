"use client";

import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";

export default function Navbar() {
  const { user, signOut } = useAuth();
  return (
    <header className="w-full border-b border-black/10 dark:border-white/15">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="font-semibold">Splitwise MVP</Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/dashboard" className="hover:underline">Dashboard</Link>
          {user ? (
            <button onClick={() => void signOut()} className="rounded px-3 py-1 border border-black/15 dark:border-white/20 hover:bg-black/5 dark:hover:bg-white/10">Sign out</button>
          ) : (
            <Link href="/login" className="rounded px-3 py-1 border border-black/15 dark:border-white/20 hover:bg-black/5 dark:hover:bg-white/10">Log in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}



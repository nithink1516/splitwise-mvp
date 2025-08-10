"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import RequireAuth from "@/components/RequireAuth";
import { getSupabaseClient } from "@/lib/supabase/client";
import type { AppGroup } from "@/types/db";

export default function DashboardPage() {
  const supabase = getSupabaseClient();
  const [groups, setGroups] = useState<AppGroup[]>([]);
  const [loading, setLoading] = useState<boolean>(!!supabase);
  const [name, setName] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    setLoading(true);
    supabase
      .from("app_groups")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data, error: err }) => {
        if (!active) return;
        if (err) setError(err.message);
        setGroups((data as AppGroup[]) ?? []);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [supabase]);

  async function createGroup() {
    setError(null);
    if (!supabase || !name.trim()) return;
    // Create group with a generated invite_code server-side via SQL default
    // If your table lacks invite_code, this will still work inserting just name
    const { data, error: err } = await supabase
      .from("app_groups")
      .insert({ name })
      .select("*")
      .single();
    if (err) {
      setError(err.message);
      return;
    }
    setGroups([data as AppGroup, ...groups]);
    setName("");
  }

  return (
    <RequireAuth>
      <main className="max-w-5xl mx-auto px-4 py-10 space-y-8">
        <section>
          <h1 className="text-xl font-semibold">Dashboard</h1>
          <p className="text-sm text-black/70 dark:text-white/70">
            Manage groups and expenses.
          </p>
        </section>

        <section className="space-y-4">
          <div className="rounded border p-4 border-black/15 dark:border-white/20 space-y-3">
            <h2 className="font-medium">Create a group</h2>
            <div className="flex gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Trip to Bali"
                className="flex-1 rounded border px-3 py-2 border-black/15 dark:border-white/20 bg-transparent"
              />
              <button
                onClick={createGroup}
                className="rounded bg-foreground text-background px-3 py-2 text-sm"
              >
                Add
              </button>
            </div>
            {error && (
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            )}
          </div>

          <div className="rounded border p-4 border-black/15 dark:border-white/20">
            <h2 className="font-medium mb-3">Your groups</h2>
            {loading ? (
              <p className="text-sm text-black/70 dark:text-white/70">Loading…</p>
            ) : groups.length === 0 ? (
              <p className="text-sm text-black/70 dark:text-white/70">No groups yet.</p>
            ) : (
              <ul className="space-y-2">
                {groups.map((g) => (
                  <li key={g.id} className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">{g.name}</div>
                      <div className="text-xs text-black/60 dark:text-white/60">{g.id}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/groups/${g.id}`}
                        className="rounded border px-2 py-1 text-xs border-black/15 dark:border-white/20"
                      >
                        Open
                      </Link>
                      {g.invite_code && (
                        <button
                          onClick={() => {
                            const inviteUrl = `${window.location.origin}/join/${g.invite_code}`;
                            navigator.clipboard.writeText(inviteUrl);
                            // You could add a toast notification here
                            alert('Invite link copied to clipboard!');
                          }}
                          className="rounded border px-2 py-1 text-xs border-black/15 dark:border-white/20 hover:bg-black/5 dark:hover:bg-white/10"
                        >
                          Copy invite link
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
    </RequireAuth>
  );
}



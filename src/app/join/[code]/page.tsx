"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import RequireAuth from "@/components/RequireAuth";
import { useAuth } from "@/components/AuthProvider";
import { getSupabaseClient } from "@/lib/supabase/client";

export default function JoinByCodePage() {
  const { code: raw } = useParams<{ code: string }>();
  const code = useMemo(() => (Array.isArray(raw) ? raw[0] : raw), [raw]);
  const supabase = getSupabaseClient();
  const router = useRouter();
  const { user } = useAuth();
  const [status, setStatus] = useState<string>("Checking invite…");

  useEffect(() => {
    if (!supabase || !code || !user) return;
    let active = true;
    async function join() {
      if (!supabase) return; // Additional null check
      
      try {
        // 1) Find group by invite_code
        const { data: group } = await supabase
          .from("app_groups")
          .select("*")
          .eq("invite_code", code)
          .single();
        if (!active) return;
        if (!group) {
          setStatus("Invalid invite code.");
          return;
        }
        // 2) Prefer RPC that uses auth.uid() on the server
        const rpc = await supabase.rpc("app_join_group_by_code", { p_code: code });
        if (rpc.error) {
          // Fallback: direct upsert if RPC is not defined
          const { error: errMember } = await supabase
            .from("app_group_members")
            .upsert({ group_id: group.id, user_id: user?.id })
            .select("*")
            .single();
          if (errMember) {
            setStatus("Failed to join group.");
            return;
          }
        }
        setStatus("Joined! Redirecting…");
        router.replace(`/groups/${group.id}`);
      } catch (error) {
        console.error('Error joining group:', error);
        setStatus("Failed to join group.");
      }
    }
    join();
    return () => {
      active = false;
    };
  }, [code, router, supabase, user]);

  return (
    <RequireAuth>
      <main className="max-w-5xl mx-auto px-4 py-10">
        <p className="text-sm text-black/70 dark:text-white/70">{status}</p>
      </main>
    </RequireAuth>
  );
}



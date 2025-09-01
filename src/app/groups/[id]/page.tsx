"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import RequireAuth from "@/components/RequireAuth";
import { getSupabaseClient } from "@/lib/supabase/client";
import type { AppExpense, AppGroup, AppGroupMember, AppExpenseSplit } from "@/types/db";
import { useAuth } from "@/components/AuthProvider";

export default function GroupDetailPage() {
  const params = useParams<{ id: string }>();
  const groupId = useMemo(() => (Array.isArray(params?.id) ? params.id[0] : params?.id), [params]);
  const supabase = getSupabaseClient();
  const [group, setGroup] = useState<AppGroup | null>(null);
  const [expenses, setExpenses] = useState<AppExpense[]>([]);
  const [expenseSplits, setExpenseSplits] = useState<AppExpenseSplit[]>([]);
  const [members, setMembers] = useState<AppGroupMember[]>([]);
  const [loading, setLoading] = useState<boolean>(!!supabase);
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !groupId) return;
    let active = true;
    async function fetchAll() {
      if (!supabase) return; // Additional null check
      setLoading(true);
      
      try {
        // First fetch group, expenses, and members
        const [{ data: g }, { data: e }, { data: m }] = await Promise.all([
          supabase.from("app_groups").select("*").eq("id", groupId).single(),
          supabase
            .from("app_expenses")
            .select("*")
            .eq("group_id", groupId)
            .order("created_at", { ascending: false }),
          supabase
            .from("app_group_members")
            .select("*")
            .eq("group_id", groupId)
            .order("joined_at", { ascending: true }),
        ]);
        
        if (!active) return;
        
        // Then fetch splits using the expense IDs we just got
        const expenseIds = (e as AppExpense[])?.map(exp => exp.id) ?? [];
        const { data: s } = await supabase
          .from("app_expense_splits")
          .select("*")
          .in("expense_id", expenseIds)
          .order("created_at", { ascending: true });
        
        if (!active) return;
        
        setGroup((g as AppGroup) ?? null);
        setExpenses((e as AppExpense[]) ?? []);
        setMembers((m as AppGroupMember[]) ?? []);
        setExpenseSplits((s as AppExpenseSplit[]) ?? []);
      } catch (error) {
        console.error('Error fetching group data:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
    return () => {
      active = false;
    };
  }, [groupId, supabase]);

  const { user } = useAuth();

  async function addExpense() {
    setError(null);
    if (!supabase || !groupId || selectedMembers.length === 0) return;
    const amountNum = Number(amount);
    if (!desc.trim() || !Number.isFinite(amountNum)) return;
    
    // Calculate split amount per person
    const splitAmount = amountNum / selectedMembers.length;
    
    // Insert expense
    const { data: expense, error: err } = await supabase
      .from("app_expenses")
      .insert({
        group_id: groupId,
        description: desc,
        amount: amountNum,
        created_by: user?.id ?? null,
      })
      .select("*")
      .single();
    
    if (err) {
      setError(err.message);
      return;
    }
    
    // Insert splits for each selected member
    const splits = selectedMembers.map(userId => ({
      expense_id: expense.id,
      user_id: userId,
      share_amount: splitAmount,
    }));
    
    const { error: splitErr } = await supabase
      .from("app_expense_splits")
      .insert(splits);
    
    if (splitErr) {
      setError(splitErr.message);
      return;
    }
    
    setExpenses([expense as AppExpense, ...expenses]);
    setDesc("");
    setAmount("");
    setSelectedMembers([]);
  }

  return (
    <RequireAuth>
      <main className="max-w-5xl mx-auto px-4 py-10 space-y-6">
        <div className="text-sm"><Link href="/dashboard" className="hover:underline">← Back to dashboard</Link></div>
        {loading ? (
          <p className="text-sm text-black/70 dark:text-white/70">Loading…</p>
        ) : !group ? (
          <p className="text-sm text-black/70 dark:text-white/70">Group not found.</p>
        ) : (
          <>
            <h1 className="text-xl font-semibold">{group.name}</h1>

            <section className="rounded border p-4 border-black/15 dark:border-white/20">
              <h2 className="font-medium mb-3">Members ({members.length})</h2>
              {members.length === 0 ? (
                <p className="text-sm text-black/70 dark:text-white/70">No members yet.</p>
              ) : (
                <ul className="space-y-1">
                  {members.map((member) => (
                    <li key={member.user_id} className="text-sm">
                      <span className="font-medium">{member.user_id}</span>
                      {member.role && <span className="text-black/60 dark:text-white/60"> • {member.role}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded border p-4 border-black/15 dark:border-white/20 space-y-3">
              <h2 className="font-medium">Add expense</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <input
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="Dinner"
                  className="rounded border px-3 py-2 border-black/15 dark:border-white/20 bg-transparent"
                />
                <input
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="42.50"
                  inputMode="decimal"
                  className="rounded border px-3 py-2 border-black/15 dark:border-white/20 bg-transparent"
                />
              </div>
              
              <div className="space-y-2">
                <label className="block text-sm font-medium">Split between:</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {members.map((member) => (
                    <label key={member.user_id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedMembers.includes(member.user_id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedMembers([...selectedMembers, member.user_id]);
                          } else {
                            setSelectedMembers(selectedMembers.filter(id => id !== member.user_id));
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-sm">{member.user_id.slice(0, 8)}...</span>
                    </label>
                  ))}
                </div>
              </div>
              
              <button 
                onClick={addExpense} 
                disabled={selectedMembers.length === 0}
                className="rounded bg-foreground text-background px-3 py-2 text-sm disabled:opacity-50"
              >
                Add expense (${amount ? (Number(amount) / selectedMembers.length).toFixed(2) : '0.00'} each)
              </button>
              {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            </section>

            <section className="rounded border p-4 border-black/15 dark:border-white/20">
              <h2 className="font-medium mb-3">Expenses</h2>
              {expenses.length === 0 ? (
                <p className="text-sm text-black/70 dark:text-white/70">No expenses yet.</p>
              ) : (
                <ul className="space-y-2">
                  {expenses.map((x) => {
                    const splits = expenseSplits.filter(s => s.expense_id === x.id);
                    return (
                      <li key={x.id} className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">{x.description}</div>
                          <div className="text-xs text-black/60 dark:text-white/60">
                            Paid by: {x.created_by?.slice(0, 8)}... • Split: {splits.length} people
                          </div>
                        </div>
                        <div className="text-sm">${Number(x.amount).toFixed(2)}</div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="rounded border p-4 border-black/15 dark:border-white/20">
              <h2 className="font-medium mb-3">Balances</h2>
              {(() => {
                const balances = new Map<string, number>();
                
                // Initialize balances
                members.forEach(member => balances.set(member.user_id, 0));
                
                // Calculate balances
                expenses.forEach(expense => {
                  const paidAmount = expense.amount;
                  const payerId = expense.created_by;
                  if (payerId) {
                    balances.set(payerId, (balances.get(payerId) || 0) + paidAmount);
                  }
                  
                  const splits = expenseSplits.filter(s => s.expense_id === expense.id);
                  splits.forEach(split => {
                    balances.set(split.user_id, (balances.get(split.user_id) || 0) - split.share_amount);
                  });
                });
                
                const balanceEntries = Array.from(balances.entries())
                  .map(([userId, balance]) => ({ userId, balance }))
                  .sort((a, b) => b.balance - a.balance);
                
                return (
                  <div className="space-y-2">
                    {balanceEntries.map(({ userId, balance }) => (
                      <div key={userId} className="flex justify-between items-center">
                        <span className="text-sm">{userId.slice(0, 8)}...</span>
                        <span className={`text-sm font-medium ${balance > 0 ? 'text-green-600' : balance < 0 ? 'text-red-600' : ''}`}>
                          {balance > 0 ? '+' : ''}${balance.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </section>
          </>
        )}
      </main>
    </RequireAuth>
  );
}



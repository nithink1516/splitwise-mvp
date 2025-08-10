import Link from "next/link";

export default function Home() {
  return (
    <main className="max-w-5xl mx-auto px-4 py-10">
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold">Welcome to Splitwise MVP</h1>
        <p className="text-sm text-black/70 dark:text-white/70">
          Track shared expenses with friends and groups. Create groups, add expenses,
          and see who owes whom at a glance.
        </p>
        <div className="flex gap-3">
          <Link
            href="/login"
            className="inline-flex items-center rounded border px-3 py-1.5 text-sm border-black/15 dark:border-white/20 hover:bg-black/5 dark:hover:bg-white/10"
          >
            Log in
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center rounded bg-foreground text-background px-3 py-1.5 text-sm"
          >
            Go to Dashboard
          </Link>
        </div>
      </section>
    </main>
  );
}

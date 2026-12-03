"use client";

/** Full-page status: skeleton while loading, plain words when something is wrong. Announced to screen readers. */
export function StatusScreen({ message, loading }: { message: string; loading?: boolean }) {
  return (
    <main className="mx-auto max-w-md px-5 py-10" role="status" aria-live="polite" aria-busy={loading}>
      {loading ? (
        <div className="animate-pulse space-y-4" aria-hidden="true">
          <div className="h-4 w-40 rounded bg-white/10" />
          <div className="h-10 w-3/4 rounded bg-white/10" />
          <div className="h-24 rounded-2xl bg-white/10" />
          <div className="h-14 rounded-2xl bg-white/10" />
        </div>
      ) : null}
      <p className={loading ? "sr-only" : "text-xl text-white/90"}>{message}</p>
    </main>
  );
}

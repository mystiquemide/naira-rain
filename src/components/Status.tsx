"use client";

/** Full-page status: skeleton while loading, plain words when something is wrong. Announced to screen readers. */
export function StatusScreen({ message, loading }: { message: string; loading?: boolean }) {
  return (
    <main className="mx-auto w-full max-w-md px-5 py-14" role="status" aria-live="polite" aria-busy={loading}>
      {loading ? (
        <div className="animate-pulse space-y-4" aria-hidden="true">
          <div className="h-4 w-40 rounded-[2px] bg-rule" />
          <div className="h-10 w-3/4 rounded-[2px] bg-rule" />
          <div className="h-24 rounded-lg bg-ice" />
          <div className="h-12 rounded-[2px] bg-rule" />
        </div>
      ) : null}
      <p className={loading ? "sr-only" : "font-display text-2xl font-[450] leading-snug text-ink"}>{message}</p>
    </main>
  );
}

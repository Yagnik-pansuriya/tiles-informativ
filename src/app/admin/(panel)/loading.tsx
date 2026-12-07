export default function Loading() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true">
      <div className="h-7 w-48 rounded-lg bg-fg/10" />
      <div className="h-4 w-72 rounded bg-fg/5" />
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-28 rounded-xl bg-fg/5" />
        ))}
      </div>
    </div>
  );
}

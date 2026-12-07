export default function PageSkeleton() {
  return (
    <div className="container-x animate-pulse pt-[calc(var(--header-h)+5rem)]" aria-busy="true" aria-label="Loading">
      <div className="h-3 w-32 rounded-full bg-fg/10" />
      <div className="mt-6 h-16 w-2/3 rounded-2xl bg-fg/10" />
      <div className="mt-4 h-4 w-1/2 rounded-full bg-fg/10" />
      <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="aspect-[4/5] rounded-[var(--radius)] bg-fg/[0.06]" />
        ))}
      </div>
    </div>
  );
}

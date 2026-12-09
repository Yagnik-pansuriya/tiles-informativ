import clsx from "clsx";

/** Brand mark: a basin with a falling water drop. Uses currentColor + the theme primary colour. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden className={className}>
      <path d="M20 3c3.2 4.4 5.5 7.4 5.5 10.2a5.5 5.5 0 1 1-11 0C14.5 10.4 16.8 7.4 20 3Z" fill="var(--primary)" />
      <path d="M5 22h30c0 8-6.2 14-15 14S5 30 5 22Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 36h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Text logo used when no custom logo image is set in Admin → Brand & theme. */
export default function Logo({ siteName, className }: { siteName: string; className?: string }) {
  // "Selloza Sanitaryware" → big "SELLOZA" + small "SANITARYWARE"
  const [first, ...rest] = siteName.trim().split(/\s+/);
  return (
    <span className={clsx("flex items-center gap-2.5", className)}>
      <LogoMark className="h-9 w-9 shrink-0" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-2xl tracking-[0.2em]">{first.toUpperCase()}</span>
        {rest.length > 0 && (
          <span className="mt-1 text-[0.58rem] font-medium uppercase tracking-[0.34em] text-muted">{rest.join(" ")}</span>
        )}
      </span>
    </span>
  );
}

import clsx from "clsx";
import { MARK, SELLOZA_YELLOW, WORD } from "./selloza-logo";

/** Brand mark: the yellow "o" ring of the Selloza logo. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox={MARK.viewBox} aria-hidden className={className}>
      <path fill={SELLOZA_YELLOW} fillRule="evenodd" d={MARK.accent} />
    </svg>
  );
}

/**
 * Selloza wordmark, used when no custom logo image is set in Admin → Brand & theme.
 * The lettering uses currentColor (follows the theme); the "o" keeps the brand yellow.
 */
export default function Logo({ siteName, className }: { siteName: string; className?: string }) {
  return (
    <span className={clsx("flex items-center", className)}>
      <svg viewBox={WORD.viewBox} role="img" aria-label={siteName} className="h-9 w-auto md:h-10">
        <path fill="currentColor" fillRule="evenodd" d={WORD.text} />
        <path fill={SELLOZA_YELLOW} fillRule="evenodd" d={WORD.accent} />
      </svg>
    </span>
  );
}

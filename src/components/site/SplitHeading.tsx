import { Fragment, type ElementType } from "react";
import { parseEmphasis, plainText } from "@/lib/emphasis";

type Props = {
  text: string;
  as?: ElementType;
  className?: string;
  delay?: number;
};

// Heading that reveals word-by-word when scrolled into view. Plain text stays in the DOM for SEO.
// *Starred* words get the accent style.
export default function SplitHeading({ text, as: Tag = "h2", className = "", delay = 0 }: Props) {
  return (
    <Tag className={className} data-reveal="words" style={{ "--d": `${delay}ms` } as React.CSSProperties} aria-label={plainText(text)}>
      <SplitWords text={text} />
    </Tag>
  );
}

// The word spans themselves; also used by headings that animate on mount (class "word-in").
// Spaces sit between the inline-block words, never inside them (trailing spaces there collapse).
export function SplitWords({ text }: { text: string }) {
  const words = parseEmphasis(text);
  return words.map((w, i) => (
    <Fragment key={i}>
      <span className="split-word" aria-hidden="true">
        <span className={w.em ? "italic text-primary" : undefined} style={{ "--i": i } as React.CSSProperties}>
          {w.text}
        </span>
      </span>
      {i < words.length - 1 ? " " : null}
    </Fragment>
  ));
}

import type { ElementType } from "react";

type Props = {
  text: string;
  as?: ElementType;
  className?: string;
  delay?: number;
};

// Heading that reveals word-by-word when scrolled into view. Plain text stays in the DOM for SEO.
export default function SplitHeading({ text, as: Tag = "h2", className = "", delay = 0 }: Props) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <Tag className={className} data-reveal="words" style={{ "--d": `${delay}ms` } as React.CSSProperties} aria-label={text}>
      {words.map((word, i) => (
        <span key={i} className="split-word" aria-hidden="true">
          <span style={{ "--i": i } as React.CSSProperties}>{word}</span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
}

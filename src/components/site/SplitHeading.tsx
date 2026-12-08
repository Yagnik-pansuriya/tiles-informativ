import { Fragment, type ElementType } from "react";
import { emphasisWords, stripEmphasis } from "@/lib/emphasis";

type Props = {
  text: string;
  as?: ElementType;
  className?: string;
  delay?: number;
};

// Heading that reveals word-by-word when scrolled into view. Plain text stays in the DOM for SEO.
// Words wrapped in *asterisks* are highlighted.
export default function SplitHeading({ text, as: Tag = "h2", className = "", delay = 0 }: Props) {
  const words = emphasisWords(text);
  return (
    <Tag className={className} data-reveal="words" style={{ "--d": `${delay}ms` } as React.CSSProperties} aria-label={stripEmphasis(text)}>
      {words.map((w, i) => (
        // The space sits outside the inline-block word, where it can't collapse.
        <Fragment key={i}>
          <span className="split-word" aria-hidden="true">
            <span style={{ "--i": i } as React.CSSProperties}>
              {w.em ? <span className="em">{w.word}</span> : w.word}
              {w.tail}
            </span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}

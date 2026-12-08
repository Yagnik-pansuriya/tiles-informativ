import { emphasisWords } from "@/lib/emphasis";

// Inline title with *emphasis* support (no reveal animation).
export default function RichText({ text }: { text: string }) {
  const words = emphasisWords(text);
  return (
    <>
      {words.map((w, i) => (
        <span key={i}>
          {w.em ? <span className="em">{w.word}</span> : w.word}
          {w.tail}
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </>
  );
}

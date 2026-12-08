// Titles can highlight words with *asterisks*: "Sculpted for *everyday* ritual".
// The highlighted words render in the accent serif (.em in globals.css).

export type EmphasisWord = { word: string; em: boolean; tail: string };

export const stripEmphasis = (text: string) => text.replace(/\*/g, "");

export function emphasisWords(text: string): EmphasisWord[] {
  let on = false;
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((raw) => {
      if (raw.startsWith("*")) on = true;
      const em = on;
      // Trailing punctuation after the closing asterisk stays unstyled: "*hand*." → "hand" + "."
      const [, body, tail] = raw.match(/^(.*?)([.,!?;:]*)$/) ?? [raw, raw, ""];
      if (body.endsWith("*")) on = false;
      return { word: body.replace(/\*/g, ""), em, tail };
    })
    .filter((w) => w.word || w.tail);
}

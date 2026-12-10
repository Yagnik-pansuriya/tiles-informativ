// Headings typed in the admin can mark words with *asterisks* for an accent style,
// e.g. "Ceramic, sculpted for *calm*". These helpers split such text into words.

export type EmWord = { text: string; em: boolean };

export function parseEmphasis(text: string): EmWord[] {
  const out: EmWord[] = [];
  let open = false;
  for (const raw of text.split(/\s+/).filter(Boolean)) {
    let word = raw;
    const em = open || word.startsWith("*");
    if (word.startsWith("*")) {
      word = word.slice(1);
      open = true;
    }
    // Closing marker, optionally followed by punctuation: "hand*."
    if (/\*[.,!?;:]?$/.test(word)) {
      word = word.replace(/\*([.,!?;:]?)$/, "$1");
      open = false;
    }
    if (word) out.push({ text: word, em });
  }
  return out;
}

export const plainText = (text: string) => text.replace(/\*/g, "");

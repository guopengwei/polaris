export type ExcerptSpan = { start: number; end: number };

// HTML textareas normalize CRLF. Keep a map from displayed UTF-16 offsets
// to Unicode code point offsets in the unmodified extraction used by D1.
export function excerptMatches(source: string, value: string): ExcerptSpan[] {
  const needle = value.replace(/\r\n?/g, "\n");
  if (!needle || !source) return [];
  const original = Array.from(source);
  const offsets: number[] = [];
  let displayed = "";
  for (let i = 0; i < original.length; i++) {
    offsets[displayed.length] = i;
    const token = original[i];
    if (token === "\r") {
      if (original[i + 1] === "\n") i++;
      displayed += "\n";
    } else displayed += token;
  }
  offsets[displayed.length] = original.length;
  const matches: ExcerptSpan[] = [];
  for (
    let at = displayed.indexOf(needle);
    at !== -1;
    at = displayed.indexOf(needle, at + 1)
  ) {
    const start = offsets[at];
    const end = offsets[at + needle.length];
    if (start !== undefined && end !== undefined) matches.push({ start, end });
  }
  return matches;
}

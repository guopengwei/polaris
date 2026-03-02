const SCRIPT_ESCAPE_LOOKUP: Record<string, string> = {
  "<": "\\u003c",
  ">": "\\u003e",
  "&": "\\u0026",
  "\u2028": "\\u2028",
  "\u2029": "\\u2029",
};

export function serializeJsonForScript(value: unknown): string {
  const serialized = JSON.stringify(value);
  if (serialized === undefined) {
    return "null";
  }

  // Escape characters that can break out of script tags or JS string parsing.
  return serialized.replace(
    /[<>&\u2028\u2029]/g,
    (character) => SCRIPT_ESCAPE_LOOKUP[character] ?? character,
  );
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function hasControlCharacters(value: string): boolean {
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

export function stripControlCharacters(value: string): string {
  return Array.from(value, (character) => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127 ? " " : character;
  })
    .join("")
    .replace(/\s+/gu, " ")
    .trim();
}

export function sanitizeEmailTemplateUrl(value: unknown): string {
  const input = String(value ?? "").trim();
  if (
    /^\/(?![\\/])/u.test(input) &&
    !input.includes("\\") &&
    !hasControlCharacters(input)
  ) {
    return input;
  }

  try {
    const parsed = new URL(input);
    if (
      parsed.protocol === "https:" &&
      !parsed.username &&
      !parsed.password &&
      !hasControlCharacters(input)
    ) {
      return parsed.toString();
    }
  } catch {
    // Invalid and non-allowlisted links are rendered inert.
  }

  return "#";
}

export type MarkdownUrlKind = "image" | "link";

const MARKDOWN_URL_PROTOCOL_ALLOWLIST: Record<
  MarkdownUrlKind,
  ReadonlySet<string>
> = {
  link: new Set(["http:", "https:"]),
  // Model-supplied images are intentionally disabled. Even an HTTPS image can
  // act as a tracking pixel and disclose when a patient opens a conversation.
  image: new Set(),
};

const ABSOLUTE_HTTP_URL_PATTERN = /^https?:\/\//i;

function hasUnsafeUrlCharacter(value: string) {
  for (const character of value) {
    const codePoint = character.codePointAt(0);
    if (codePoint !== undefined && (codePoint <= 0x20 || codePoint === 0x7f)) {
      return true;
    }
  }
  return false;
}

/**
 * Returns a URL only when it is safe for the requested Markdown element.
 *
 * Model-authored URLs must be absolute so protocol-relative, same-origin and
 * opaque schemes cannot inherit application privileges or browser context.
 */
export function getSafeMarkdownUrl(
  value: string | undefined,
  kind: MarkdownUrlKind,
): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const candidate = value.trim();
  if (
    !candidate ||
    !ABSOLUTE_HTTP_URL_PATTERN.test(candidate) ||
    hasUnsafeUrlCharacter(candidate)
  ) {
    return null;
  }

  try {
    const parsed = new URL(candidate);
    if (
      !MARKDOWN_URL_PROTOCOL_ALLOWLIST[kind].has(parsed.protocol) ||
      !parsed.hostname ||
      parsed.username ||
      parsed.password
    ) {
      return null;
    }
  } catch {
    return null;
  }

  return candidate;
}

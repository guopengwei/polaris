export function buildDownloadFilename(
  title: string | null,
  storageKey: string,
) {
  const fallback = storageKey.split("/").pop() || "document";
  const candidate = title?.trim() || fallback;
  const sanitized = Array.from(candidate.normalize("NFKC"))
    .map((character) => {
      const codePoint = character.codePointAt(0) ?? 0;
      return codePoint < 32 ||
        codePoint === 127 ||
        '<>:"/\\|?*'.includes(character)
        ? "-"
        : character;
    })
    .join("")
    .replace(/\s+/g, " ")
    .replace(/^[ .-]+|[ .-]+$/g, "")
    .slice(0, 180)
    .trim();
  return sanitized || "document";
}

export function buildContentDisposition(
  disposition: "inline" | "attachment",
  filename: string,
) {
  const asciiFallback =
    filename
      .replace(/[^\x20-\x7e]/g, "_")
      .replace(/["\\]/g, "_")
      .slice(0, 180) || "document";
  const encoded = encodeURIComponent(filename).replace(
    /[!'()*]/g,
    (value) => `%${value.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `${disposition}; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

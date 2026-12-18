export async function commandDigest(canonical: unknown) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(JSON.stringify(canonical)),
      ),
    ),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}

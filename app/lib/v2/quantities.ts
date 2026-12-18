export function quantities(text: string) {
  return (
    text
      .normalize("NFKC")
      .match(/[+-]?\p{N}+(?:[.,]\p{N}+)?(?:\s*[a-zA-Zμ%]+(?:\/[a-zA-Zμ]+)*)?/gu)
      ?.join("|") ?? ""
  );
}

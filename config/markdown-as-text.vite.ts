import { readFileSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import type { Plugin } from "vite";

const MARKDOWN_VIRTUAL_ID_PREFIX = "\0markdown-as-text:";

/**
 * Loads repository Markdown as a string through a virtual module. Resolving the
 * file before Vite turns it into a browser-style URL keeps valid filename
 * characters such as `:` from being interpreted as URL schemes.
 */
export function markdownAsText(): Plugin {
  const markdownFiles = new Map<string, string>();

  return {
    name: "markdown-as-text",
    enforce: "pre",
    resolveId(source, importer) {
      const sourcePath = source.split("?")[0];
      if (!sourcePath?.endsWith(".md")) {
        return null;
      }

      const importerPath = importer?.split("?")[0];
      const filePath = isAbsolute(sourcePath)
        ? sourcePath
        : importerPath
          ? resolve(dirname(importerPath), sourcePath)
          : resolve(sourcePath);
      const virtualId = `${MARKDOWN_VIRTUAL_ID_PREFIX}${encodeURIComponent(filePath)}`;
      markdownFiles.set(virtualId, filePath);
      return virtualId;
    },
    load(id) {
      const filePath = markdownFiles.get(id);
      if (!filePath) {
        return null;
      }

      return {
        code: `export default ${JSON.stringify(readFileSync(filePath, "utf8"))};`,
        map: null,
      };
    },
  };
}

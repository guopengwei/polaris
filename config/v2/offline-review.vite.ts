import { normalizePath, type Plugin } from "vite";

// Qualification has no release authority. Keep fixture reports, synthetic
// assessments and disposition writes outside every runtime environment,
// including development. Tests and disposable rehearsals load these in Node.
function check(id: string) {
  const path = normalizePath(id).split(/[?#]/u, 1)[0] ?? "";
  if (
    /(?:^|\/)(?:app\/lib\/v2\/(?:qualification|report-sources|trial|trial-history)\.server|workers\/workflows\/report-preview)\.ts$/u.test(
      path,
    )
  )
    throw new Error("Offline clinical review cannot run in Care Space");
}

export function offlineReviewBoundary(): Plugin {
  return {
    name: "care-space-offline-review",
    enforce: "pre",
    load(id) {
      check(id);
      return null;
    },
    generateBundle(_options, output) {
      for (const file of Object.values(output))
        if (file.type === "chunk")
          for (const id of Object.keys(file.modules)) check(id);
      this.info(
        "Offline clinical review excluded from " + this.environment.name,
      );
    },
  };
}

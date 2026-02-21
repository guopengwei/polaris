import { describe, expect, it } from "vitest";
import { scanSourceText } from "../scripts/i18n/scan-hardcoded-strings.mjs";

function scanText(sourceText: string) {
  return scanSourceText({
    sourceText,
    sourceFilePath: "virtual.tsx",
    projectRelativePath: "app/routes/virtual.tsx",
  });
}

describe("i18n hardcoded-string scanner", () => {
  it("flags hardcoded JSX children", () => {
    const findings = scanText(`
      export default function Demo() {
        return <button>Save changes</button>;
      }
    `);

    expect(findings).toHaveLength(1);
    expect(findings[0]?.context).toBe("jsx-text");
    expect(findings[0]?.text).toBe("Save changes");
  });

  it("flags hardcoded text in toast calls", () => {
    const findings = scanText(`
      import { toast } from "sonner";

      export function showToast() {
        toast.error("Upload failed. Please retry.");
      }
    `);

    expect(findings).toHaveLength(1);
    expect(findings[0]?.context).toBe("call-expression");
    expect(findings[0]?.detail).toBe("toast.error");
  });

  it("ignores non-user-facing literals like class names and routes", () => {
    const findings = scanText(`
      export default function Demo() {
        return (
          <div className="flex items-center gap-2">
            <a href="/dashboard">{" "}</a>
          </div>
        );
      }
    `);

    expect(findings).toEqual([]);
  });

  it("supports inline suppression comments", () => {
    const findings = scanText(`
      export default function Demo() {
        return (
          <>
            {/* i18n-scan-ignore-next-line */}
            <p>NCCN v1.2026</p>
            <p>Translate me</p> {/* i18n-scan-ignore */}
          </>
        );
      }
    `);

    expect(findings).toEqual([]);
  });
});

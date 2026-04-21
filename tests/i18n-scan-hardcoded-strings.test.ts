import { describe, expect, it } from "vitest";
import { scanSourceText } from "../scripts/i18n/scan-hardcoded-strings.mjs";

function scanText(
  sourceText: string,
  {
    sourceFilePath = "virtual.tsx",
    projectRelativePath = "app/routes/virtual.tsx",
  }: {
    sourceFilePath?: string;
    projectRelativePath?: string;
  } = {},
) {
  return scanSourceText({
    sourceText,
    sourceFilePath,
    projectRelativePath,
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

  it("flags hardcoded email/template properties in ts files", () => {
    const findings = scanText(
      `
        export const template = {
          subject: "Reminder: Your task is due soon",
          html: "<p>Open Support Workspace</p>",
        };
      `,
      {
        sourceFilePath: "virtual.ts",
        projectRelativePath: "app/lib/services/virtual.ts",
      },
    );

    expect(findings).toHaveLength(2);
    expect(findings.map((finding) => finding.context)).toEqual(
      expect.arrayContaining(["object-property", "object-property"]),
    );
    expect(findings.map((finding) => finding.detail)).toEqual(
      expect.arrayContaining(["subject", "html"]),
    );
  });

  it("ignores machine-readable error codes in ts files", () => {
    const findings = scanText(
      `
        export function loader() {
          return data({ error: "forbidden" }, { status: 403 });
        }
      `,
      {
        sourceFilePath: "virtual.ts",
        projectRelativePath: "app/routes/api/virtual.ts",
      },
    );

    expect(findings).toEqual([]);
  });
});

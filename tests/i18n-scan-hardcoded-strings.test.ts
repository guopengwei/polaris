import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  scanSourceText,
  shouldSkipSourceFile,
} from "../scripts/i18n/scan-hardcoded-strings.mjs";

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
  it("scans ordinary i18n source while excluding dictionary content", () => {
    expect(
      shouldSkipSourceFile(
        resolve(process.cwd(), "app/lib/i18n/runtime-copy.ts"),
      ),
    ).toBe(false);
    expect(
      shouldSkipSourceFile(
        resolve(process.cwd(), "app/lib/i18n/locales/es.ts"),
      ),
    ).toBe(true);
    expect(
      shouldSkipSourceFile(
        resolve(process.cwd(), "app/lib/i18n/legal-documents/es.ts"),
      ),
    ).toBe(true);
  });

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
            {/* i18n-scan-ignore-next-line -- reviewed standard identifier */}
            <p>NCCN v1.2026</p>
            <p>Translate me</p> {/* i18n-scan-ignore -- scanner fixture */}
          </>
        );
      }
    `);

    expect(findings).toEqual([]);
  });

  it("rejects stale suppression entries", () => {
    const findings = scanText(`
      // i18n-scan-ignore-next-line -- no longer needed
      const internalCode = "machine_code";
    `);

    expect(findings).toEqual([
      expect.objectContaining({
        context: "allowlist",
        detail: "stale-ignore",
      }),
    ]);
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

  it("flags component copy in props and nullish defaults", () => {
    const findings = scanText(`
      export function Empty({ description }: { description?: string }) {
        return (
          <EmptyState
            title={description ?? "No records are available yet"}
            description="Upload a document to get started"
          />
        );
      }
    `);

    expect(findings.map(({ text }) => text).sort()).toEqual([
      "No records are available yet",
      "Upload a document to get started",
    ]);
  });

  it("flags prose API errors while allowing stable machine codes", () => {
    const findings = scanText(
      `
        export function action() {
          return data({
            code: "settings_write_failed",
            error: "Unable to save settings. Please try again.",
          }, { status: 500 });
        }
      `,
      {
        sourceFilePath: "virtual.ts",
        projectRelativePath: "app/routes/api/virtual.ts",
      },
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({
      context: "object-property",
      detail: "error",
      text: "Unable to save settings. Please try again.",
    });
  });
});

it("recognizes the Care Space three-language attribute helper and still reports untranslated attributes", () => {
  const text =
    'const { t } = useCopy(); const view = <input title={t("Search labs", "搜索化验", "بحث التحاليل")} placeholder="Enter value" />;';
  const results = scanText(text, { projectRelativePath: "app/v2/labs.tsx" });
  expect(results.map((r) => r.text)).toEqual(["Enter value"]);
  expect(scanText(text)).toHaveLength(4);
  expect(
    scanText(text.replace(', "بحث التحاليل"', ""), {
      projectRelativePath: "app/v2/labs.tsx",
    }),
  ).toHaveLength(3);
});

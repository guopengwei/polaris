import { Link, StyleSheet, Text, View } from "@react-pdf/renderer";

import {
  type MarkdownTextRun,
  parseMarkdownToBlocks,
} from "../../utils/markdown-parser";
import { DataTable } from "./data-table";
import { SectionHeading } from "./section-heading";

const styles = StyleSheet.create({
  standardParagraph: {
    marginBottom: 8,
    color: "#1e293b",
    fontSize: 10,
    lineHeight: 1.5,
  },
  paragraph: {
    marginBottom: 7,
    color: "#1e293b",
    fontSize: 9.75,
    lineHeight: 1.55,
  },
  listRow: {
    flexDirection: "row",
    marginBottom: 5,
    paddingRight: 4,
  },
  standardListRow: {
    flexDirection: "row",
    marginBottom: 4,
  },
  listPrefix: {
    width: 16,
    fontSize: 9.75,
    color: "#1d4ed8",
  },
  standardListPrefix: {
    width: 14,
    fontSize: 10,
    color: "#334155",
  },
  listText: {
    flex: 1,
    fontSize: 9.75,
    color: "#1e293b",
    lineHeight: 1.5,
  },
  standardListText: {
    flex: 1,
    fontSize: 10,
    color: "#1e293b",
    lineHeight: 1.4,
  },
  codeBlock: {
    marginTop: 6,
    marginBottom: 10,
    padding: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    backgroundColor: "#f8fafc",
  },
  codeText: {
    fontSize: 9,
    color: "#0f172a",
  },
  bold: {
    fontWeight: "bold",
  },
  italic: {
    fontStyle: "italic",
  },
  inlineCode: {
    color: "#334155",
    fontFamily: "Courier",
    fontSize: 8.75,
  },
  link: {
    color: "#1d4ed8",
    textDecoration: "none",
  },
});

type RichTextProps = {
  markdown: string;
  variant?: "standard" | "research";
};

function InlineRuns({
  runs,
  fallback,
}: {
  runs: MarkdownTextRun[];
  fallback: string;
}) {
  if (runs.length === 0) return <>{fallback}</>;

  return (
    <>
      {runs.map((run, index) => {
        const style = {
          ...(run.bold ? styles.bold : {}),
          ...(run.italic ? styles.italic : {}),
          ...(run.code ? styles.inlineCode : {}),
          ...(run.href ? styles.link : {}),
        };
        const key = `${index}:${run.text}`;
        return run.href ? (
          <Link key={key} src={run.href} style={style}>
            {run.text}
          </Link>
        ) : (
          <Text key={key} style={style}>
            {run.text}
          </Text>
        );
      })}
    </>
  );
}

export function RichText({ markdown, variant = "standard" }: RichTextProps) {
  const blocks = parseMarkdownToBlocks(markdown);
  const isResearch = variant === "research";
  const keyCounts = new Map<string, number>();

  const uniqueKey = (base: string): string => {
    const next = (keyCounts.get(base) ?? 0) + 1;
    keyCounts.set(base, next);
    return next === 1 ? base : `${base}-${next}`;
  };

  return (
    <View>
      {blocks.map((block) => {
        switch (block.type) {
          case "heading":
            return (
              <SectionHeading
                depth={block.depth}
                key={uniqueKey(`heading:${block.text}`)}
                variant={variant}
              >
                <InlineRuns runs={block.runs} fallback={block.text} />
              </SectionHeading>
            );
          case "paragraph":
            return (
              <Text
                key={uniqueKey(`paragraph:${block.text}`)}
                style={isResearch ? styles.paragraph : styles.standardParagraph}
              >
                <InlineRuns runs={block.runs} fallback={block.text} />
              </Text>
            );
          case "list": {
            let orderedCounter = 0;
            return (
              <View key={uniqueKey(`list:${block.items.join("|")}`)}>
                {block.items.map((item) => {
                  const prefix = block.ordered ? `${orderedCounter + 1}.` : "•";
                  orderedCounter += 1;

                  return (
                    <View
                      key={uniqueKey(`list-item:${item}`)}
                      style={
                        isResearch ? styles.listRow : styles.standardListRow
                      }
                    >
                      <Text
                        style={
                          isResearch
                            ? styles.listPrefix
                            : styles.standardListPrefix
                        }
                      >
                        {prefix}
                      </Text>
                      <Text
                        style={
                          isResearch ? styles.listText : styles.standardListText
                        }
                      >
                        <InlineRuns
                          runs={block.itemRuns[orderedCounter - 1] ?? []}
                          fallback={item}
                        />
                      </Text>
                    </View>
                  );
                })}
              </View>
            );
          }
          case "table":
            return (
              <DataTable
                key={uniqueKey(`table:${block.headers.join("|")}`)}
                headers={block.headers}
                rows={block.rows}
              />
            );
          case "code":
            return (
              <View
                key={uniqueKey(`code:${block.text}`)}
                style={styles.codeBlock}
              >
                <Text style={styles.codeText}>{block.text}</Text>
              </View>
            );
          default:
            return null;
        }
      })}
    </View>
  );
}

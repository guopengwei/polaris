import { StyleSheet, Text, View } from "@react-pdf/renderer";

import { parseMarkdownToBlocks } from "../../utils/markdown-parser";
import { DataTable } from "./data-table";
import { SectionHeading } from "./section-heading";

const styles = StyleSheet.create({
  paragraph: {
    marginBottom: 8,
    color: "#1e293b",
    fontSize: 10,
    lineHeight: 1.5,
  },
  listRow: {
    flexDirection: "row",
    marginBottom: 4,
  },
  listPrefix: {
    width: 14,
    fontSize: 10,
    color: "#334155",
  },
  listText: {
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
});

type RichTextProps = {
  markdown: string;
};

export function RichText({ markdown }: RichTextProps) {
  const blocks = parseMarkdownToBlocks(markdown);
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
              <SectionHeading key={uniqueKey(`heading:${block.text}`)}>
                {block.text}
              </SectionHeading>
            );
          case "paragraph":
            return (
              <Text
                key={uniqueKey(`paragraph:${block.text}`)}
                style={styles.paragraph}
              >
                {block.text}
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
                      style={styles.listRow}
                    >
                      <Text style={styles.listPrefix}>{prefix}</Text>
                      <Text style={styles.listText}>{item}</Text>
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

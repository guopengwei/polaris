import { StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatTranslation } from "~/lib/i18n/format";

const styles = StyleSheet.create({
  root: {
    position: "absolute",
    left: 32,
    right: 32,
    bottom: 20,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  researchRoot: {
    position: "absolute",
    left: 40,
    right: 40,
    bottom: 20,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  text: {
    fontSize: 9,
    color: "#64748b",
  },
});

type PageFooterProps = {
  label: string;
  pageLabelTemplate: string;
  variant?: "standard" | "research";
};

export function PageFooter({
  label,
  pageLabelTemplate,
  variant = "standard",
}: PageFooterProps) {
  return (
    <View
      style={variant === "research" ? styles.researchRoot : styles.root}
      fixed
    >
      <Text style={styles.text}>{label}</Text>
      <Text
        style={styles.text}
        render={({ pageNumber, totalPages }) =>
          formatTranslation(pageLabelTemplate, {
            page: pageNumber,
            total: totalPages,
          })
        }
      />
    </View>
  );
}

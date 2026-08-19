import { StyleSheet, Text, View } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 8,
    rowGap: 4,
    columnGap: 8,
  },
  researchContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: "#e2e8f0",
    rowGap: 6,
    columnGap: 12,
  },
  item: {
    width: "48%",
  },
  researchItem: {
    width: "47%",
  },
  label: {
    fontSize: 9,
    color: "#64748b",
    textTransform: "uppercase",
  },
  researchLabel: {
    fontSize: 7.5,
    color: "#64748b",
    textTransform: "uppercase",
  },
  value: {
    marginTop: 2,
    fontSize: 10,
    color: "#0f172a",
  },
  researchValue: {
    marginTop: 2.5,
    fontSize: 9,
    color: "#0f172a",
  },
});

export type MetadataItem = {
  label: string;
  value: string;
};

type MetadataBlockProps = {
  items: MetadataItem[];
  variant?: "standard" | "research";
};

export function MetadataBlock({
  items,
  variant = "standard",
}: MetadataBlockProps) {
  if (items.length === 0) {
    return null;
  }

  const isResearch = variant === "research";
  return (
    <View style={isResearch ? styles.researchContainer : styles.container}>
      {items.map((item) => (
        <View
          key={`${item.label}:${item.value}`}
          style={isResearch ? styles.researchItem : styles.item}
        >
          <Text style={isResearch ? styles.researchLabel : styles.label}>
            {item.label}
          </Text>
          <Text style={isResearch ? styles.researchValue : styles.value}>
            {item.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

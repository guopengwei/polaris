import { StyleSheet, Text, View } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 8,
    rowGap: 4,
    columnGap: 8,
  },
  item: {
    width: "48%",
  },
  label: {
    fontSize: 9,
    color: "#64748b",
    textTransform: "uppercase",
  },
  value: {
    marginTop: 2,
    fontSize: 10,
    color: "#0f172a",
  },
});

export type MetadataItem = {
  label: string;
  value: string;
};

type MetadataBlockProps = {
  items: MetadataItem[];
};

export function MetadataBlock({ items }: MetadataBlockProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {items.map((item) => (
        <View key={`${item.label}:${item.value}`} style={styles.item}>
          <Text style={styles.label}>{item.label}</Text>
          <Text style={styles.value}>{item.value}</Text>
        </View>
      ))}
    </View>
  );
}

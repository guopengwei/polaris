import { StyleSheet, Text, View } from "@react-pdf/renderer";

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
  text: {
    fontSize: 9,
    color: "#64748b",
  },
});

export function PageFooter() {
  return (
    <View style={styles.root} fixed>
      <Text style={styles.text}>Polaris Report</Text>
      <Text
        style={styles.text}
        render={({ pageNumber, totalPages }) =>
          `Page ${pageNumber} of ${totalPages}`
        }
      />
    </View>
  );
}

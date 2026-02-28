import { StyleSheet, Text, View } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  table: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#cbd5e1",
  },
  row: {
    flexDirection: "row",
  },
  headerCell: {
    flex: 1,
    backgroundColor: "#eff6ff",
    padding: 6,
    borderRightWidth: 1,
    borderRightColor: "#cbd5e1",
    fontSize: 9,
    fontWeight: "bold",
    color: "#0f172a",
  },
  cell: {
    flex: 1,
    padding: 6,
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    borderRightWidth: 1,
    borderRightColor: "#e2e8f0",
    fontSize: 9,
    color: "#1e293b",
  },
});

type DataTableProps = {
  headers: string[];
  rows: string[][];
};

export function DataTable({ headers, rows }: DataTableProps) {
  if (headers.length === 0) {
    return null;
  }

  return (
    <View style={styles.table}>
      <View style={styles.row}>
        {headers.map((header) => (
          <Text key={header} style={styles.headerCell}>
            {header}
          </Text>
        ))}
      </View>
      {rows.map((row) => (
        <View key={`row:${row.join("|")}`} style={styles.row}>
          {headers.map((_, columnIndex) => (
            <Text
              key={`cell:${headers[columnIndex] ?? columnIndex}:${
                row[columnIndex] ?? ""
              }`}
              style={styles.cell}
            >
              {row[columnIndex] ?? ""}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

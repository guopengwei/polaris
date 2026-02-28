import { StyleSheet, Text, View } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  root: {
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#cbd5e1",
    paddingBottom: 8,
  },
  title: {
    color: "#1d4ed8",
    fontSize: 16,
    fontWeight: "bold",
  },
  subtitle: {
    marginTop: 4,
    color: "#334155",
    fontSize: 10,
  },
});

type PageHeaderProps = {
  title: string;
  subtitle?: string;
};

export function PageHeader({ title, subtitle }: PageHeaderProps) {
  return (
    <View style={styles.root}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

import { StyleSheet, Text, View } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  root: {
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#cbd5e1",
    paddingBottom: 8,
  },
  researchRoot: {
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#cbd5e1",
    paddingBottom: 10,
  },
  title: {
    color: "#1d4ed8",
    fontSize: 16,
    fontWeight: "bold",
  },
  researchTitle: {
    color: "#1e3a5f",
    fontSize: 19,
    fontWeight: "bold",
  },
  subtitle: {
    marginTop: 4,
    color: "#334155",
    fontSize: 10,
  },
  researchSubtitle: {
    marginTop: 5,
    color: "#334155",
    fontSize: 9.5,
  },
});

type PageHeaderProps = {
  title: string;
  subtitle?: string;
  variant?: "standard" | "research";
};

export function PageHeader({
  title,
  subtitle,
  variant = "standard",
}: PageHeaderProps) {
  const isResearch = variant === "research";
  return (
    <View style={isResearch ? styles.researchRoot : styles.root}>
      <Text style={isResearch ? styles.researchTitle : styles.title}>
        {title}
      </Text>
      {subtitle ? (
        <Text style={isResearch ? styles.researchSubtitle : styles.subtitle}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

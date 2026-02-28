import { StyleSheet, Text } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  text: {
    marginTop: 10,
    marginBottom: 6,
    color: "#0f172a",
    fontSize: 12,
    fontWeight: "bold",
  },
});

type SectionHeadingProps = {
  children: string;
};

export function SectionHeading({ children }: SectionHeadingProps) {
  return <Text style={styles.text}>{children}</Text>;
}

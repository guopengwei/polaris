import { StyleSheet, Text, View } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  root: {
    marginTop: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    backgroundColor: "#f8fafc",
  },
  text: {
    fontSize: 9,
    color: "#475569",
    lineHeight: 1.4,
  },
});

export function MedicalDisclaimer() {
  return (
    <View style={styles.root}>
      <Text style={styles.text}>
        This report is informational and does not replace advice from a licensed
        clinician. Confirm all decisions with your care team.
      </Text>
    </View>
  );
}

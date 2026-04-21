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

export type MedicalDisclaimerProps = {
  label: string;
  text: string;
};

export function MedicalDisclaimer({ label, text }: MedicalDisclaimerProps) {
  return (
    <View style={styles.root}>
      <Text style={styles.text}>{`${label} ${text}`}</Text>
    </View>
  );
}

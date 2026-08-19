import { StyleSheet, Text } from "@react-pdf/renderer";
import type React from "react";

const styles = StyleSheet.create({
  standard: {
    marginTop: 10,
    marginBottom: 6,
    color: "#0f172a",
    fontSize: 12,
    fontWeight: "bold",
  },
  primary: {
    marginTop: 18,
    marginBottom: 8,
    paddingBottom: 5,
    borderBottomWidth: 0.75,
    borderBottomColor: "#cbd5e1",
    color: "#0f172a",
    fontSize: 14,
    fontWeight: "bold",
  },
  secondary: {
    marginTop: 12,
    marginBottom: 5,
    color: "#1e3a5f",
    fontSize: 11.5,
    fontWeight: "bold",
  },
  tertiary: {
    marginTop: 9,
    marginBottom: 4,
    color: "#334155",
    fontSize: 10.5,
    fontWeight: "bold",
  },
});

type SectionHeadingProps = {
  children: React.ReactNode;
  depth?: number;
  variant?: "standard" | "research";
};

export function SectionHeading({
  children,
  depth = 2,
  variant = "standard",
}: SectionHeadingProps) {
  const style =
    variant === "standard"
      ? styles.standard
      : depth <= 2
        ? styles.primary
        : depth === 3
          ? styles.secondary
          : styles.tertiary;

  return (
    <Text
      minPresenceAhead={variant === "research" ? 32 : undefined}
      style={style}
    >
      {children}
    </Text>
  );
}

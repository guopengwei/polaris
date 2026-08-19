import { Document, Page, StyleSheet, View } from "@react-pdf/renderer";
import type React from "react";

import {
  MedicalDisclaimer,
  type MedicalDisclaimerProps,
} from "./medical-disclaimer";
import { MetadataBlock, type MetadataItem } from "./metadata-block";
import { PageFooter } from "./page-footer";
import { PageHeader } from "./page-header";

const styles = StyleSheet.create({
  page: {
    paddingTop: 28,
    paddingBottom: 42,
    paddingHorizontal: 32,
    fontSize: 10,
    lineHeight: 1.5,
    color: "#0f172a",
  },
  researchPage: {
    paddingTop: 34,
    paddingBottom: 46,
    paddingHorizontal: 40,
    fontSize: 10,
    lineHeight: 1.5,
    color: "#0f172a",
  },
  content: {
    flexGrow: 1,
  },
});

type ReportShellProps = {
  title: string;
  subtitle?: string;
  metadata?: MetadataItem[];
  footerLabel: string;
  pageLabelTemplate: string;
  medicalDisclaimer: MedicalDisclaimerProps;
  presentation?: "standard" | "research";
  children: React.ReactNode;
};

export function ReportShell({
  title,
  subtitle,
  metadata = [],
  footerLabel,
  pageLabelTemplate,
  medicalDisclaimer,
  presentation = "standard",
  children,
}: ReportShellProps) {
  const isResearch = presentation === "research";
  return (
    <Document>
      <Page size="A4" style={isResearch ? styles.researchPage : styles.page}>
        <PageHeader title={title} subtitle={subtitle} variant={presentation} />
        <MetadataBlock items={metadata} variant={presentation} />
        <View style={styles.content}>{children}</View>
        <MedicalDisclaimer {...medicalDisclaimer} />
        <PageFooter
          label={footerLabel}
          pageLabelTemplate={pageLabelTemplate}
          variant={presentation}
        />
      </Page>
    </Document>
  );
}

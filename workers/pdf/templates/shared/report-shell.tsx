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
  children: React.ReactNode;
};

export function ReportShell({
  title,
  subtitle,
  metadata = [],
  footerLabel,
  pageLabelTemplate,
  medicalDisclaimer,
  children,
}: ReportShellProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PageHeader title={title} subtitle={subtitle} />
        <MetadataBlock items={metadata} />
        <View style={styles.content}>{children}</View>
        <MedicalDisclaimer {...medicalDisclaimer} />
        <PageFooter label={footerLabel} pageLabelTemplate={pageLabelTemplate} />
      </Page>
    </Document>
  );
}

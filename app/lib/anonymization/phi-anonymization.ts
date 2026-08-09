/**
 * Limited pattern-based PHI redaction utilities.
 *
 * This helper is not sufficient to claim HIPAA Safe Harbor or expert-
 * determination de-identification. Keep sponsor export release-gated until
 * every free-text field and supported language passes an approved leakage
 * validation process.
 */

export type AnonymizationOptions = {
  dateShiftDays?: number;
  preserveAge?: boolean;
  removeAllDates?: boolean;
};

const SECTION_HEADING_LEADS = new Set([
  "Assistant",
  "Assessment",
  "Clinical",
  "Diagnosis",
  "Discharge",
  "Findings",
  "History",
  "Impression",
  "Medical",
  "Oncology",
  "Pathology",
  "Plan",
  "Progress",
  "Radiology",
  "Report",
  "Summary",
  "Treatment",
]);

export class PhiAnonymizer {
  private readonly dateShiftOffset: number;

  constructor(options: AnonymizationOptions = {}) {
    this.dateShiftOffset =
      options.dateShiftDays ?? Math.floor(Math.random() * 30);
  }

  anonymize(text: string, options: AnonymizationOptions = {}): string {
    let cleaned = text;
    cleaned = this.removeAddresses(cleaned);
    cleaned = this.removeNames(cleaned);
    cleaned = this.anonymizeDates(cleaned, options);
    cleaned = this.removePhoneNumbers(cleaned);
    cleaned = this.removeFaxNumbers(cleaned);
    cleaned = this.removeEmails(cleaned);
    cleaned = this.removeSSNs(cleaned);
    cleaned = this.removeMedicalRecordNumbers(cleaned);
    cleaned = this.removeHealthPlanNumbers(cleaned);
    cleaned = this.removeAccountNumbers(cleaned);
    cleaned = this.removeCertificateNumbers(cleaned);
    cleaned = this.removeVehicleIdentifiers(cleaned);
    cleaned = this.removeDeviceIdentifiers(cleaned);
    cleaned = this.removeUrls(cleaned);
    cleaned = this.removeIpAddresses(cleaned);
    cleaned = cleaned.replace(
      /fingerprint|iris scan|retina scan|voice print|DNA/gi,
      "[BIOMETRIC]",
    );
    cleaned = cleaned.replace(/photograph|photo|image of face/gi, "[PHOTO]");
    cleaned = this.removeUniqueIdentifiers(cleaned);
    return cleaned;
  }

  private removeNames(text: string): string {
    // Redact explicitly labelled names before broad title-case matching. Clinical
    // exports commonly use uppercase and "SURNAME, GIVEN" formats.
    let output = text.replace(
      /\b(patient|name|client)\s*:\s*(?:[A-Z][A-Z'’-]{1,}(?:\s+[A-Z][A-Z'’-]{1,}){0,3},\s*[A-Z][A-Z'’-]{1,}(?:\s+[A-Z][A-Z'’-]{1,}){0,3}|[A-Z][A-Za-z'’-]{1,}(?:\s+[A-Z][A-Za-z'’-]{1,}){1,4})\b/giu,
      "$1: [NAME]",
    );
    output = output.replace(
      /\b(?:Mr\.?|Mrs\.?|Ms\.?|Dr\.?|Prof\.?|Rev\.?)\s+(?:[A-Z][A-Za-z'’-]{1,})(?:\s+[A-Z][A-Za-z'’-]{1,}){0,4}\b/gu,
      "[NAME]",
    );
    output = output.replace(
      /\b[A-Z][A-Z'’-]{1,},\s*[A-Z][A-Z'’-]{1,}(?:\s+[A-Z][A-Z'’-]{1,}){0,3}\b/gu,
      "[NAME]",
    );
    output = output.replace(
      /\b([A-Z][a-z]{2,})\s+[A-Z][a-z]{2,}(\s+[A-Z][a-z]{2,})?\b/g,
      (match, leadWord: string) => {
        if (SECTION_HEADING_LEADS.has(leadWord)) {
          return match;
        }
        return "[NAME]";
      },
    );
    return output;
  }

  private removeAddresses(text: string): string {
    let output = text.replace(/\b[A-Z][a-z]+,\s*[A-Z]{2}\b/g, "[CITY_STATE]");
    output = output.replace(
      /\b\d+\s+([A-Z][a-z]+\s+)+(Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Court|Ct|Circle|Cir|Way)\b/gi,
      "[ADDRESS]",
    );
    output = output.replace(/\bP\.?O\.?\s*Box\s+\d+\b/gi, "[PO_BOX]");
    output = output.replace(/\b\d{5}(-\d{4})?\b/g, "[ZIP]");
    return output;
  }

  private anonymizeDates(text: string, options: AnonymizationOptions): string {
    let output = text;
    if (options.removeAllDates) {
      output = output.replace(/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/g, "[DATE]");
      output = output.replace(
        /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}\b/gi,
        "[DATE]",
      );
      output = output.replace(
        /\b\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}\b/gi,
        "[DATE]",
      );
      output = output.replace(/\b\d{4}[/-]\d{1,2}[/-]\d{1,2}\b/g, "[DATE]");
    } else {
      output = output.replace(
        /\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/g,
        (_match, month, day, year) => {
          const date = new Date(
            Number.parseInt(year, 10),
            Number.parseInt(month, 10) - 1,
            Number.parseInt(day, 10),
          );
          date.setDate(date.getDate() + this.dateShiftOffset);
          return `[DATE_SHIFTED:${date.getFullYear()}]`;
        },
      );
    }

    if (options.preserveAge !== false) {
      output = output.replace(
        /\b(age|aged|years old):\s*(\d+)\b/gi,
        (_match, prefix, age) => {
          const ageNum = Number.parseInt(age, 10);
          if (ageNum > 89) {
            return `${prefix}: >89`;
          }
          return `${prefix}: ${age}`;
        },
      );
    }

    return output;
  }

  private removePhoneNumbers(text: string): string {
    let output = text.replace(/\(\d{3}\)\s*\d{3}[-.\s]?\d{4}\b/g, "[PHONE]");
    output = output.replace(/\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g, "[PHONE]");
    output = output.replace(/\b1[-.]?\d{3}[-.]?\d{3}[-.]?\d{4}\b/g, "[PHONE]");
    output = output.replace(
      /\+\d{1,3}[-.\s]?\(?\d{1,4}\)?[-.\s]?\d{1,4}[-.\s]?\d{1,9}/g,
      "[PHONE]",
    );
    return output;
  }

  private removeFaxNumbers(text: string): string {
    return this.removePhoneNumbers(text);
  }

  private removeEmails(text: string): string {
    return text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[EMAIL]");
  }

  private removeSSNs(text: string): string {
    return text.replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[SSN]");
  }

  private removeMedicalRecordNumbers(text: string): string {
    return text.replace(
      /\bMRN\s*[:#]?\s*[A-Z0-9][A-Z0-9-]{2,}\b/gi,
      "MRN: [REDACTED]",
    );
  }

  private removeHealthPlanNumbers(text: string): string {
    return text.replace(/\bHPN[:\s]*\d+\b/gi, "HPN: [REDACTED]");
  }

  private removeAccountNumbers(text: string): string {
    return text.replace(/\bAccount\s+#?\s*\d+\b/gi, "Account [REDACTED]");
  }

  private removeCertificateNumbers(text: string): string {
    return text.replace(/\bLicense\s+#?\s*\d+\b/gi, "License [REDACTED]");
  }

  private removeVehicleIdentifiers(text: string): string {
    return text.replace(
      /\b[A-Z0-9]{1,3}-[A-Z0-9]{1,4}-[A-Z0-9]{1,4}\b/g,
      "[VEHICLE]",
    );
  }

  private removeDeviceIdentifiers(text: string): string {
    return text.replace(/\bSerial\s+#?\s*[A-Z0-9]+\b/gi, "[DEVICE]");
  }

  private removeUrls(text: string): string {
    return text.replace(/\bhttps?:\/\/[^\s/$.?#].[^\s]*\b/gi, "[URL]");
  }

  private removeIpAddresses(text: string): string {
    let output = text.replace(/\b\d{1,3}(\.\d{1,3}){3}\b/g, "[IP]");
    output = output.replace(
      /\b(?=[0-9a-f:]*[0-9a-f])(?:[0-9a-f]{1,4}:){2,7}[0-9a-f]{1,4}\b/gi,
      "[IP6]",
    );
    output = output.replace(/\b[0-9a-f]{1,4}::[0-9a-f]{1,4}\b/gi, "[IP6]");
    output = output.replace(/\b::1\b/gi, "[IP6]");
    return output;
  }

  private removeUniqueIdentifiers(text: string): string {
    return text.replace(/\bID[:\s]*[A-Z0-9-]+\b/gi, "[IDENTIFIER]");
  }
}

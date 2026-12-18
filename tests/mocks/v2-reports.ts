import { coerceGuidelineAnalysisPayload } from "~/lib/guideline/report";
import { inspectSource } from "~/lib/v2/attestation.server";
import { mutate } from "~/lib/v2/care.server";
import { acceptUpload, completeIngestion } from "~/lib/v2/records.server";
import { applyCredential, reviewCredential } from "~/lib/v2/team.server";
import { submitted } from "./v2-records";

export function guidelineFixture(patient: string) {
  const report = coerceGuidelineAnalysisPayload(null);
  report.executiveSummary = patient;
  report.diagnosis.oneLineSummary = "Not assessed";
  report.holisticCare.nutritionalStrategy.dietaryApproach = "Not assessed";
  report.holisticCare.psychosocial.heritableRiskAnalysis = "Not assessed";
  report.holisticCare.psychosocial.caregiverGuidance = "Not assessed";
  const evidenceRefs = ["patient:1", "guideline:1"];
  const guidelineSections = ["Records"];
  report.evidenceAssessment = {
    findings: [
      {
        statement: patient,
        priority: "standard",
        certainty: "unknown",
        evidenceRefs,
        guidelineSections,
        scoreRationale: "Insufficient evidence.",
        reportPaths: ["$.executiveSummary"],
        sourceExcerpts: [
          { sourceRef: "patient:1", quote: patient },
          { sourceRef: "guideline:1", quote: "Review the record." },
        ],
      },
    ],
    scoreRationale: {
      explanation: "No score.",
      evidenceRefs,
      guidelineSections,
    },
  };
  return report;
}

export function opinionFixture(decision: string, quote: string) {
  return {
    assessmentStatus: "partial",
    overallConfidence: "low",
    executiveSummary: quote,
    diagnosticCertainty: {
      assessment: "not_assessed",
      confidence: "low",
      explanation: "Not assessed",
      differentialDiagnoses: [],
      recommendedTests: [],
      diagnosticQuality: "Not assessed",
    },
    treatmentReview: {
      currentApproachAssessment: "Not assessed",
      alignmentWithStandards: "Not assessed",
      alternativeOptions: [],
      clinicalTrialMatching: [],
      emergingTherapies: [],
    },
    gapsIdentified: [],
    redFlags: [],
    questionsForOncologist: [],
    patientActions: [],
    candidAssessment: "Professional review required.",
    keyTakeaways: [quote],
    evidenceBindings: [
      { sourceRef: "patient:" + decision, statement: quote, quote },
    ],
  };
}

export function frame(report: unknown) {
  return {
    finishReason: "STOP",
    truncated: false,
    text: JSON.stringify(report),
  };
}

export async function reportCase() {
  const data = await submitted();
  const { db, mei, reviewer, nora, storage } = data;
  const invitation = await mutate(db, mei, "mei", "invite", {
    kind: "invite",
    scope: "physician",
    recipient: "nora@example.test",
  });
  const grant = await mutate(db, nora, "mei", "accept", {
    kind: "accept",
    invitation: invitation.id,
  });
  await applyCredential(db, nora, "physician");
  const { id: credential } = await reviewCredential(
    db,
    reviewer,
    nora.id,
    true,
    "physician",
  );
  async function share(quote: string) {
    const key = crypto.randomUUID();
    const file = new File(["Sample 2026-11-14\n" + quote], "fixture.txt", {
      type: "text/plain",
    });
    const { id: document } = await acceptUpload(
      db,
      storage,
      mei,
      "mei",
      key,
      file,
    );
    await completeIngestion(db, storage, document);
    const { id: decision } = await mutate(db, mei, "mei", key + "review", {
      kind: "review",
      document,
      revision: 1,
      date: "2026-11-14",
      quote,
    });
    const { id: assignment } = await mutate(db, mei, "mei", key + "share", {
      kind: "shareSource",
      credential,
      previous: null,
      decision,
      grant: grant.id,
    });
    async function attest() {
      await inspectSource(db, storage, nora, "mei", assignment);
      await mutate(db, nora, "mei", key + "attest", {
        kind: "attest",
        assignment,
        reviewed: true,
        reply: "Sample review.",
      });
    }
    return { document, decision, assignment, quote, attest };
  }
  return { ...data, grant: grant.id, share };
}

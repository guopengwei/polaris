import { getRuntimeEnv } from "@workers/shared/bindings";
import { LanguageGenerationError } from "@workers/shared/language-guardrail";
import { and, eq } from "drizzle-orm";
import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";
import { db } from "~/lib/database/db.server";
import {
  guidelineAnalysisRuns,
  secondOpinionReports,
} from "~/lib/database/schema";
import type { GuidelineAnalysisPayload } from "~/lib/guideline/contract";
import { normalizeGuidelineAnalysisPayload } from "~/lib/guideline/report";
import { resolveKnownLanguageCode } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type { TranslatedDerivative } from "~/lib/i18n/translated-derivative";
import type { SecondOpinionPayload } from "~/lib/second-opinion/contract";
import {
  translateGuidelineAnalysisPayloadForSupportDisplay,
  translateSecondOpinionPayloadForSupportDisplay,
} from "~/lib/services/support-ai-report-translation.server";
import {
  ensureFeatureAccess,
  withAuditLog,
} from "~/lib/services/support-workspace-features.server";
import {
  createRateLimitKey,
  requireRateLimit,
} from "~/lib/utils/rate-limit.server";

type TranslateArtifactType = "guideline_analysis" | "second_opinion";

export type SupportAiReportTranslationResponse =
  | {
      ok: true;
      artifactType: TranslateArtifactType;
      artifactId: string;
      translated: GuidelineAnalysisPayload | SecondOpinionPayload;
      derivative: TranslatedDerivative<
        GuidelineAnalysisPayload | SecondOpinionPayload
      >;
      cached: boolean;
    }
  | {
      ok: false;
      error:
        | "method_not_allowed"
        | "invalid_json"
        | "invalid_payload"
        | "not_found"
        | "language_generation_failed"
        | "translation_failed";
    };

export async function action({ request }: ActionFunctionArgs) {
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);

  if (request.method !== "POST") {
    return data<SupportAiReportTranslationResponse>(
      { ok: false, error: "method_not_allowed" },
      { status: 405 },
    );
  }

  try {
    const payloadResult = await readPayload(request);
    if (payloadResult.invalidJson) {
      return data<SupportAiReportTranslationResponse>(
        { ok: false, error: "invalid_json" },
        { status: 400 },
      );
    }
    const payload = payloadResult.payload;
    const patientId =
      typeof payload.patientId === "string" ? payload.patientId : "";
    const artifactType =
      typeof payload.artifactType === "string" ? payload.artifactType : "";
    const artifactId =
      typeof payload.artifactId === "string" ? payload.artifactId : "";

    if (!patientId || !artifactId) {
      return data<SupportAiReportTranslationResponse>(
        { ok: false, error: "invalid_payload" },
        { status: 400 },
      );
    }

    if (
      artifactType !== "guideline_analysis" &&
      artifactType !== "second_opinion"
    ) {
      return data<SupportAiReportTranslationResponse>(
        { ok: false, error: "invalid_payload" },
        { status: 400 },
      );
    }

    const context = await ensureFeatureAccess({
      request,
      patientId,
      feature: "support.translate-ai-report",
      requireManage: false,
    });

    await requireRateLimit(
      createRateLimitKey(context.user.id, "support_translate_ai_report"),
      { windowMs: 60_000, maxRequests: 30 },
      uiCopy.common.messages.tooManyRequests,
    );

    const targetLanguage = (
      await resolveEffectiveAiLanguageResolution({
        request,
        user: context.user,
      })
    ).language;

    if (artifactType === "guideline_analysis") {
      const run = await db.query.guidelineAnalysisRuns.findFirst({
        where: and(
          eq(guidelineAnalysisRuns.patientId, patientId),
          eq(guidelineAnalysisRuns.id, artifactId),
        ),
        columns: {
          analysis: true,
          language: true,
        },
      });

      if (!run) {
        return data<SupportAiReportTranslationResponse>(
          { ok: false, error: "not_found" },
          { status: 404 },
        );
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(run.analysis);
      } catch {
        return data<SupportAiReportTranslationResponse>(
          { ok: false, error: "translation_failed" },
          { status: 422 },
        );
      }

      const normalized = normalizeGuidelineAnalysisPayload(parsed);
      if (!normalized) {
        return data<SupportAiReportTranslationResponse>(
          { ok: false, error: "translation_failed" },
          { status: 422 },
        );
      }

      const result = await withAuditLog(
        {
          context,
          action: "translate_guideline_analysis_display",
          resourceType: "guideline_analysis_run",
          resourceId: artifactId,
          metadata: { targetLanguage },
        },
        async () => {
          return await translateGuidelineAnalysisPayloadForSupportDisplay({
            env: getRuntimeEnv(),
            runId: artifactId,
            payload: normalized,
            sourceLanguage: resolveKnownLanguageCode(run.language) ?? "en",
            targetLanguage,
          });
        },
      );

      if (!result) {
        return data<SupportAiReportTranslationResponse>(
          { ok: false, error: "translation_failed" },
          { status: 500 },
        );
      }

      return data<SupportAiReportTranslationResponse>(
        {
          ok: true,
          artifactType,
          artifactId,
          translated: result.translated,
          derivative: result.derivative,
          cached: result.cached,
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const report = await db.query.secondOpinionReports.findFirst({
      where: and(
        eq(secondOpinionReports.patientId, patientId),
        eq(secondOpinionReports.id, artifactId),
      ),
      columns: {
        report: true,
        language: true,
      },
    });

    if (!report) {
      return data<SupportAiReportTranslationResponse>(
        { ok: false, error: "not_found" },
        { status: 404 },
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(report.report);
    } catch {
      return data<SupportAiReportTranslationResponse>(
        { ok: false, error: "translation_failed" },
        { status: 422 },
      );
    }

    if (!parsed || typeof parsed !== "object") {
      return data<SupportAiReportTranslationResponse>(
        { ok: false, error: "translation_failed" },
        { status: 422 },
      );
    }

    const result = await withAuditLog(
      {
        context,
        action: "translate_second_opinion_display",
        resourceType: "second_opinion_report",
        resourceId: artifactId,
        metadata: { targetLanguage },
      },
      async () => {
        return await translateSecondOpinionPayloadForSupportDisplay({
          env: getRuntimeEnv(),
          reportId: artifactId,
          payload: parsed as SecondOpinionPayload,
          sourceLanguage: resolveKnownLanguageCode(report.language) ?? "en",
          targetLanguage,
        });
      },
    );

    if (!result) {
      return data<SupportAiReportTranslationResponse>(
        { ok: false, error: "translation_failed" },
        { status: 500 },
      );
    }

    return data<SupportAiReportTranslationResponse>(
      {
        ok: true,
        artifactType,
        artifactId,
        translated: result.translated,
        derivative: result.derivative,
        cached: result.cached,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (_error) {
    if (_error instanceof Response) {
      throw _error;
    }

    if (_error instanceof LanguageGenerationError) {
      return data<SupportAiReportTranslationResponse>(
        { ok: false, error: "language_generation_failed" },
        { status: 422 },
      );
    }

    // Avoid logging/reporting translated content (PHI). Just return a generic error.
    return data<SupportAiReportTranslationResponse>(
      { ok: false, error: "translation_failed" },
      { status: 500 },
    );
  }
}

async function readPayload(request: Request): Promise<{
  payload: Record<string, unknown>;
  invalidJson: boolean;
}> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      const body = await request.json();
      return {
        payload:
          typeof body === "object" && body !== null
            ? (body as Record<string, unknown>)
            : {},
        invalidJson: false,
      };
    } catch {
      return { payload: {}, invalidJson: true };
    }
  }
  if (contentType.includes("form")) {
    const formData = await request.formData();
    return {
      payload: Object.fromEntries(formData.entries()),
      invalidJson: false,
    };
  }
  return { payload: {}, invalidJson: false };
}

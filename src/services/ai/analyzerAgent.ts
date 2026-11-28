import { Schema } from "firebase/ai";
import { ai } from "../firebase";
import {
  createHybridGenerativeModel,
  extractJsonObject,
  mapInferenceSource,
  resolveInferenceMode,
} from "./hybridClient";
import type {
  AnalysisResult,
  AuditFinding,
  DocumentCategory,
  HybridModePreference,
  RiskLevel,
  Stage2Engine,
} from "../../types/privacy";

export interface Stage2Output {
  analysis: AnalysisResult;
  stage2Engine: Stage2Engine;
  stage2LatencyMs: number;
  warning?: string;
}

const ANALYSIS_SCHEMA = Schema.object({
  properties: {
    riskLevel: Schema.enumString({ enum: ["low", "medium", "high", "critical"] }),
    riskScore: Schema.integer(),
    executiveSummary: Schema.string(),
    findings: Schema.array({
      items: Schema.object({
        properties: {
          severity: Schema.enumString({ enum: ["low", "medium", "high"] }),
          title: Schema.string(),
          detail: Schema.string(),
        },
      }),
    }),
    actionItems: Schema.array({ items: Schema.string() }),
    safeRewrite: Schema.string(),
  },
});

function normalizeAnalysis(raw: Partial<AnalysisResult>): AnalysisResult {
  const validLevels: RiskLevel[] = ["low", "medium", "high", "critical"];
  const riskLevel: RiskLevel = validLevels.includes(raw.riskLevel as RiskLevel)
    ? (raw.riskLevel as RiskLevel)
    : "medium";

  const riskScore =
    typeof raw.riskScore === "number" && Number.isFinite(raw.riskScore)
      ? Math.max(0, Math.min(100, Math.round(raw.riskScore)))
      : 50;

  const findings: AuditFinding[] = Array.isArray(raw.findings)
    ? raw.findings.slice(0, 12).map((f) => ({
        severity:
          f?.severity === "low" || f?.severity === "high" ? f.severity : "medium",
        title: String(f?.title ?? "Security Observation").slice(0, 160),
        detail: String(f?.detail ?? "").slice(0, 600),
      }))
    : [];

  const actionItems = Array.isArray(raw.actionItems)
    ? raw.actionItems.slice(0, 12).map((item) => String(item).slice(0, 300))
    : [];

  return {
    riskLevel,
    riskScore,
    executiveSummary: String(
      raw.executiveSummary ?? "Sanitized document analyzed successfully.",
    ).slice(0, 4500),
    findings,
    actionItems,
    safeRewrite: String(raw.safeRewrite ?? "").slice(0, 45000),
  };
}

/**
 * Stage 2 Deep Analysis:
 * Operates strictly on the REDACTED text (with [PERSON_1], [API_KEY_1], etc.).
 * Uses InferenceMode.PREFER_IN_CLOUD by default so complex reasoning runs on
 * Cloud Gemini while automatically falling back to on-device if offline.
 */
export async function runStage2Analysis(params: {
  redactedText: string;
  category: DocumentCategory;
  focus: "audit" | "summary" | "rewrite";
  modePreference: HybridModePreference;
  cloudModelName: string;
}): Promise<Stage2Output> {
  const startedAt = performance.now();

  if (!ai) {
    return {
      stage2Engine: "offline-unavailable",
      stage2LatencyMs: Math.round(performance.now() - startedAt),
      warning:
        "Firebase AI Logic is not configured. Configure .env.local to enable Stage 2 cloud/on-device analysis.",
      analysis: {
        riskLevel: "medium",
        riskScore: 45,
        executiveSummary:
          "Local redaction succeeded, but Firebase AI Logic keys are not configured yet for Stage 2 analysis.",
        findings: [
          {
            severity: "medium",
            title: "Firebase Project Configuration Required",
            detail:
              "Add your VITE_FIREBASE_* keys in .env.local to run Gemini cloud & hybrid inference.",
          },
        ],
        actionItems: [
          "Copy .env.example to .env.local and add your Firebase Web App credentials.",
          "Enable Firebase AI Logic and App Check in your Firebase project.",
        ],
        safeRewrite: params.redactedText,
      },
    };
  }

  const mode = resolveInferenceMode(params.modePreference, "analysis");

  try {
    const model = createHybridGenerativeModel({
      mode,
      cloudModelName: params.cloudModelName,
      temperature: 0.25,
      maxOutputTokens: 2048,
      systemInstruction:
        "You are VeilGuard, a senior security, privacy, and compliance analyst. You receive sanitized text where PII has already been replaced with bracketed placeholders like [PERSON_1] or [API_KEY_1]. Preserve all bracketed placeholders verbatim in your safeRewrite so the client can re-hydrate them locally.",
      inCloudGenerationConfig: {
        responseMimeType: "application/json",
        responseSchema: ANALYSIS_SCHEMA,
      },
    });

    const prompt = [
      `Document Category: ${params.category}`,
      `Primary Focus: ${params.focus}`,
      "Analyze the REDACTED document below. Do NOT invent missing PII—keep placeholders like [PERSON_1], [EMAIL_1], [API_KEY_1] intact in `safeRewrite` (and advise rotating leaked secrets like [API_KEY_1]).",
      "Return ONLY valid JSON matching this exact structure (no markdown):",
      '{"riskLevel":"low|medium|high|critical","riskScore":0,"executiveSummary":"...","findings":[{"severity":"low|medium|high","title":"...","detail":"..."}],"actionItems":["..."],"safeRewrite":"..."}',
      "",
      "REDACTED DOCUMENT:",
      params.redactedText,
    ].join("\n");

    const result = await model.generateContent(prompt);
    const parsed = extractJsonObject<Partial<AnalysisResult>>(result.response.text());
    const stage2Engine = mapInferenceSource(
      result.response.inferenceSource,
      mode === "only_on_device" ? "on-device" : "cloud",
    );

    return {
      analysis: normalizeAnalysis(parsed),
      stage2Engine,
      stage2LatencyMs: Math.round(performance.now() - startedAt),
    };
  } catch (err) {
    const offline = typeof navigator !== "undefined" && !navigator.onLine;
    return {
      stage2Engine: "offline-unavailable",
      stage2LatencyMs: Math.round(performance.now() - startedAt),
      warning:
        err instanceof Error
          ? err.message
          : "Stage 2 analysis could not complete.",
      analysis: {
        riskLevel: "medium",
        riskScore: 50,
        executiveSummary: offline
          ? "You are currently offline and no on-device model was available for Stage 2 deep analysis. Stage 1 kept all sensitive data protected locally."
          : "Stage 2 analysis encountered an error. Inspect your Firebase AI Logic setup or App Check debug token.",
        findings: [
          {
            severity: "medium",
            title: offline ? "Offline Mode Active" : "Stage 2 Inference Fallback",
            detail:
              err instanceof Error
                ? err.message
                : "Unable to reach cloud or on-device Stage 2 model.",
          },
        ],
        actionItems: [
          "Verify your internet connection or Chrome Gemini Nano availability.",
          "Check App Check & Firebase AI Logic provisioning in Firebase Console.",
        ],
        safeRewrite: params.redactedText,
      },
    };
  }
}

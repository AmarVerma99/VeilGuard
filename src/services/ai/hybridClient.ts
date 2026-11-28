import {
  getGenerativeModel,
  InferenceMode,
  InferenceSource,
  type GenerativeModel,
  type HybridParams,
  type ModelParams,
} from "firebase/ai";
import { ai } from "../firebase";
import type { HybridModePreference } from "../../types/privacy";

export type LocalModelAvailability =
  | "available"
  | "downloadable"
  | "downloading"
  | "unavailable";

export interface LocalDeviceCapability {
  status: LocalModelAvailability;
  detail: string;
}

interface ChromeLanguageModelGlobal {
  availability?: (options?: {
    expectedInputs?: Array<{ type: "text"; languages?: string[] }>;
    expectedOutputs?: Array<{ type: "text"; languages?: string[] }>;
  }) => Promise<LocalModelAvailability>;
}

const ON_DEVICE_IO_OPTIONS = {
  expectedInputs: [{ type: "text" as const, languages: ["en"] }],
  expectedOutputs: [{ type: "text" as const, languages: ["en"] }],
};

/**
 * Probes Chrome's built-in Prompt API (Gemini Nano) availability without
 * throwing on non-Chrome browsers, so the UI can display live device readiness.
 */
export async function checkOnDeviceCapability(): Promise<LocalDeviceCapability> {
  if (typeof window === "undefined") {
    return { status: "unavailable", detail: "Non-browser environment" };
  }

  try {
    const lm = (window as unknown as { LanguageModel?: ChromeLanguageModelGlobal })
      .LanguageModel;
    if (lm && typeof lm.availability === "function") {
      const status = await lm.availability(ON_DEVICE_IO_OPTIONS);
      if (status === "available") {
        return {
          status: "available",
          detail: "Gemini Nano ready on-device",
        };
      }
      if (status === "downloadable" || status === "downloading") {
        return {
          status,
          detail:
            status === "downloading"
              ? "Gemini Nano downloading on-device"
              : "Gemini Nano downloadable on user action",
        };
      }
      return {
        status: "unavailable",
        detail: "Gemini Nano unavailable on this device — cloud fallback active",
      };
    }

    const legacyAi = (
      window as unknown as {
        ai?: { languageModel?: { capabilities?: () => Promise<{ available?: string }> } };
      }
    ).ai;

    if (legacyAi?.languageModel?.capabilities) {
      const caps = await legacyAi.languageModel.capabilities();
      if (caps.available === "readily") {
        return { status: "available", detail: "Gemini Nano ready on-device" };
      }
      if (caps.available === "after-download") {
        return {
          status: "downloadable",
          detail: "Gemini Nano downloadable on user action",
        };
      }
    }
  } catch {
    // Fall through to unavailable
  }

  return {
    status: "unavailable",
    detail: "Browser lacks built-in Gemini Nano — automatic cloud fallback",
  };
}

export function resolveInferenceMode(
  preference: HybridModePreference,
  stage: "redaction" | "analysis",
): InferenceMode {
  switch (preference) {
    case "only-on-device":
      return InferenceMode.ONLY_ON_DEVICE;
    case "only-cloud":
      return InferenceMode.ONLY_IN_CLOUD;
    case "prefer-on-device":
      return InferenceMode.PREFER_ON_DEVICE;
    case "auto":
    default:
      return stage === "redaction"
        ? InferenceMode.PREFER_ON_DEVICE
        : InferenceMode.PREFER_IN_CLOUD;
  }
}

export function createHybridGenerativeModel(options: {
  mode: InferenceMode;
  cloudModelName: string;
  systemInstruction?: string;
  temperature?: number;
  maxOutputTokens?: number;
  inCloudGenerationConfig?: ModelParams["generationConfig"];
}): GenerativeModel {
  if (!ai) {
    throw new Error(
      "Firebase AI Logic is not configured yet. Add your Firebase keys in .env.local.",
    );
  }

  const hybridParams: HybridParams = {
    mode: options.mode,
    onDeviceParams: {
      createOptions: {
        temperature: options.temperature ?? 0.2,
        topK: 3,
        ...ON_DEVICE_IO_OPTIONS,
        ...(options.systemInstruction
          ? {
              initialPrompts: [
                {
                  role: "system",
                  content: [{ type: "text", value: options.systemInstruction }],
                },
              ],
            }
          : {}),
      },
    },
    inCloudParams: {
      model: options.cloudModelName,
      systemInstruction: options.systemInstruction,
      generationConfig: {
        temperature: options.temperature ?? 0.2,
        maxOutputTokens: options.maxOutputTokens ?? 2048,
        ...options.inCloudGenerationConfig,
      },
    },
  };

  return getGenerativeModel(ai, hybridParams);
}

/**
 * Triggers Chrome's on-device Gemini Nano model download via Firebase AI Logic's
 * official initializeDeviceModel hook when triggered by a user click.
 */
export async function warmupOnDeviceModel(
  cloudModelName: string,
  onProgress?: (pct: number) => void,
): Promise<void> {
  const model = createHybridGenerativeModel({
    mode: InferenceMode.PREFER_ON_DEVICE,
    cloudModelName,
  });
  await model.initializeDeviceModel((progressValue) => {
    onProgress?.(Math.round(progressValue * 100));
  });
}

export function mapInferenceSource(
  source: InferenceSource | undefined,
  fallback: "on-device" | "cloud",
): "on-device" | "cloud" {
  if (source === InferenceSource.ON_DEVICE) return "on-device";
  if (source === InferenceSource.IN_CLOUD) return "cloud";
  return fallback;
}

/**
 * Strips optional markdown code fences and extracts the first JSON object
 * from a model response (especially helpful for compact on-device outputs).
 */
export function extractJsonObject<T>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error("Model returned non-JSON output.");
  }
}

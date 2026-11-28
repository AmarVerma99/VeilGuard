import { InferenceMode } from "firebase/ai";
import { ai } from "../firebase";
import {
  applyRedactions,
  buildEntityCatalog,
  detectDeterministicEntities,
  type DetectedCandidate,
} from "../privacy/regexGuard";
import {
  createHybridGenerativeModel,
  extractJsonObject,
  mapInferenceSource,
  resolveInferenceMode,
} from "./hybridClient";
import type {
  EntityType,
  HybridModePreference,
  RedactionResult,
  Stage1Engine,
} from "../../types/privacy";

interface AiEntityPayload {
  entities?: Array<{
    value?: string;
    type?: string;
  }>;
}

const VALID_ENTITY_TYPES = new Set<EntityType>([
  "PERSON",
  "EMAIL",
  "PHONE",
  "SSN",
  "CREDIT_CARD",
  "API_KEY",
  "IP_ADDRESS",
  "ORG",
  "LOCATION",
  "DATE_DOB",
  "MEDICAL_ID",
  "CUSTOM",
]);

function normalizeEntityType(raw: string | undefined): EntityType {
  const upper = (raw ?? "").trim().toUpperCase();
  if (upper === "ORGANIZATION" || upper === "COMPANY") return "ORG";
  if (upper === "ADDRESS" || upper === "CITY" || upper === "COUNTRY") return "LOCATION";
  if (upper === "DOB" || upper === "DATE_OF_BIRTH") return "DATE_DOB";
  if (upper === "NAME" || upper === "FULL_NAME") return "PERSON";
  if (upper === "SECRET" || upper === "TOKEN") return "API_KEY";
  if (VALID_ENTITY_TYPES.has(upper as EntityType)) {
    return upper as EntityType;
  }
  return "CUSTOM";
}

/**
 * Stage 1 Privacy Shield:
 * 1) Always executes deterministic regex & custom term detection locally.
 * 2) Runs Firebase AI Logic (default: InferenceMode.PREFER_ON_DEVICE) to detect
 *    contextual entities (people, orgs, locations, DOBs) before cloud Stage 2.
 */
export async function runStage1Redaction(params: {
  rawText: string;
  customTerms: string[];
  modePreference: HybridModePreference;
  cloudModelName: string;
  maxOnDeviceChars: number;
}): Promise<RedactionResult> {
  const startedAt = performance.now();
  const candidates: DetectedCandidate[] = detectDeterministicEntities(
    params.rawText,
    params.customTerms,
  );

  let stage1Engine: Stage1Engine = "regex-only";
  let aiWarning: string | undefined;

  if (ai) {
    const mode = resolveInferenceMode(params.modePreference, "redaction");
    const isLongDoc =
      params.rawText.length > params.maxOnDeviceChars &&
      mode === InferenceMode.PREFER_ON_DEVICE;

    try {
      const model = createHybridGenerativeModel({
        mode: isLongDoc ? InferenceMode.ONLY_IN_CLOUD : mode,
        cloudModelName: params.cloudModelName,
        temperature: 0.1,
        maxOutputTokens: 1024,
        systemInstruction:
          "You are a strict PII extraction engine. Return only JSON listing sensitive entities verbatim from the text.",
        inCloudGenerationConfig: {
          responseMimeType: "application/json",
        },
      });

      const prompt = [
        "Extract sensitive PII and confidential identifiers verbatim from the text below.",
        "Focus on: PERSON (full names), ORG (company/clinic names), LOCATION (street addresses, cities), DATE_DOB (birth dates), MEDICAL_ID, API_KEY.",
        "Return ONLY valid JSON with exact schema:",
        '{"entities":[{"value":"exact substring from text","type":"PERSON|ORG|LOCATION|DATE_DOB|MEDICAL_ID|API_KEY"}]}',
        "",
        "TEXT:",
        params.rawText.slice(0, params.maxOnDeviceChars),
      ].join("\n");

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      const parsed = extractJsonObject<AiEntityPayload>(responseText);

      const sourceTag = mapInferenceSource(
        result.response.inferenceSource,
        mode === InferenceMode.ONLY_IN_CLOUD ? "cloud" : "on-device",
      );
      stage1Engine = sourceTag;

      const aiItems = Array.isArray(parsed.entities) ? parsed.entities : [];
      for (const item of aiItems) {
        if (typeof item.value === "string" && item.value.trim().length >= 2) {
          candidates.push({
            value: item.value.trim(),
            type: normalizeEntityType(item.type),
            source: sourceTag === "on-device" ? "on-device-ai" : "cloud-ai",
          });
        }
      }
    } catch (err) {
      stage1Engine = "regex-only";
      aiWarning =
        err instanceof Error
          ? `AI entity pass fell back to deterministic regex shield (${err.message})`
          : "AI entity pass fell back to deterministic regex shield.";
    }
  } else {
    aiWarning =
      "Firebase config missing — running local deterministic regex privacy shield only.";
  }

  const entities = buildEntityCatalog(candidates, params.rawText);
  const { redactedText, counts } = applyRedactions(params.rawText, entities);
  const stage1LatencyMs = Math.round(performance.now() - startedAt);

  return {
    redactedText,
    entities,
    counts,
    stage1Engine,
    stage1LatencyMs,
    aiWarning,
  };
}

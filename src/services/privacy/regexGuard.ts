import type { EntityType, RedactedEntity, RedactionSource } from "../../types/privacy";

export interface DetectedCandidate {
  value: string;
  type: EntityType;
  source: RedactionSource;
}

interface PatternRule {
  type: EntityType;
  regex: RegExp;
}

const DETERMINISTIC_RULES: PatternRule[] = [
  {
    type: "API_KEY",
    regex:
      /\b(?:sk_(?:live|test|demo)_[A-Za-z0-9]{12,}|AIza[0-9A-Za-z\-_]{20,}|ghp_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})\b/g,
  },
  {
    type: "EMAIL",
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    type: "SSN",
    regex: /\b\d{3}-\d{2}-\d{4}\b/g,
  },
  {
    type: "CREDIT_CARD",
    regex: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g,
  },
  {
    type: "MEDICAL_ID",
    regex: /\b(?:MRN|MED|PAT|TAX)[-\s:]?\d{4,10}\b|\b\d{2}-\d{7}\b/gi,
  },
  {
    type: "IP_ADDRESS",
    regex: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g,
  },
  {
    type: "PHONE",
    regex:
      /(?:\+\d{1,3}[-\s.]?)?(?:\(\d{2,4}\)|\d{2,4})[-\s.]?\d{3,4}[-\s.]?\d{4}\b/g,
  },
];

/**
 * Runs deterministic regex detection for structured secrets and PII so that
 * high-risk tokens (emails, keys, SSNs, card numbers, IPs, phones) are always
 * caught locally even if an AI model misses them or is unavailable.
 */
export function detectDeterministicEntities(
  text: string,
  customTerms: string[] = [],
): DetectedCandidate[] {
  const candidates: DetectedCandidate[] = [];

  for (const rule of DETERMINISTIC_RULES) {
    const matches = text.match(rule.regex);
    if (!matches) continue;
    for (const match of matches) {
      const cleaned = match.trim();
      if (cleaned.length >= 4) {
        candidates.push({
          value: cleaned,
          type: rule.type,
          source: "regex",
        });
      }
    }
  }

  for (const rawTerm of customTerms) {
    const term = rawTerm.trim();
    if (term.length >= 2) {
      candidates.push({
        value: term,
        type: "CUSTOM",
        source: "manual",
      });
    }
  }

  return candidates;
}

/**
 * Deduplicates detected entities (preferring deterministic/manual sources over
 * probabilistic AI detections when identical values appear) and assigns
 * deterministic typed placeholders like [PERSON_1], [EMAIL_1].
 */
export function buildEntityCatalog(
  candidates: DetectedCandidate[],
  sourceText: string,
): RedactedEntity[] {
  const seenByValue = new Map<string, DetectedCandidate>();
  const sourcePriority: Record<RedactionSource, number> = {
    manual: 4,
    regex: 3,
    "on-device-ai": 2,
    "cloud-ai": 1,
  };

  for (const candidate of candidates) {
    const value = candidate.value.trim();
    if (value.length < 2) continue;
    if (!sourceText.includes(value)) continue;
    // Ignore values that already look like placeholders
    if (/^\[[A-Z_]+_\d+\]$/.test(value)) continue;

    const key = value.toLowerCase();
    const existing = seenByValue.get(key);
    if (
      !existing ||
      sourcePriority[candidate.source] > sourcePriority[existing.source]
    ) {
      seenByValue.set(key, { ...candidate, value });
    }
  }

  // Sort longest values first so partial substrings don't break longer matches
  const sorted = Array.from(seenByValue.values()).sort(
    (a, b) => b.value.length - a.value.length,
  );

  const typeCounters: Record<string, number> = {};

  return sorted.map((item, idx) => {
    const nextCount = (typeCounters[item.type] ?? 0) + 1;
    typeCounters[item.type] = nextCount;
    return {
      id: `ent_${idx}_${item.type}`,
      placeholder: `[${item.type}_${nextCount}]`,
      originalValue: item.value,
      type: item.type,
      source: item.source,
      enabled: true,
    };
  });
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Applies all currently enabled entities to produce the sanitized text and
 * per-category counts. Runs synchronously in browser RAM.
 */
export function applyRedactions(
  sourceText: string,
  entities: RedactedEntity[],
): { redactedText: string; counts: Record<string, number> } {
  let output = sourceText;
  const counts: Record<string, number> = {};

  // Sort longest originalValue first to prevent nested placeholder collisions
  const active = entities
    .filter((e) => e.enabled)
    .sort((a, b) => b.originalValue.length - a.originalValue.length);

  for (const entity of active) {
    const pattern = new RegExp(escapeRegExp(entity.originalValue), "g");
    const matches = output.match(pattern);
    if (matches && matches.length > 0) {
      output = output.replace(pattern, entity.placeholder);
      counts[entity.type] = (counts[entity.type] ?? 0) + 1;
    }
  }

  return { redactedText: output, counts };
}

import type { RedactedEntity } from "../../types/privacy";

export interface TextSegment {
  text: string;
  entity?: RedactedEntity;
}

/**
 * Restores masked placeholders (e.g. [PERSON_1]) back to original values
 * strictly in browser RAM for local copy/export.
 */
export function rehydrateTextLocally(
  redactedOutput: string,
  entities: RedactedEntity[],
): string {
  let restored = redactedOutput;
  for (const entity of entities) {
    if (!entity.enabled) continue;
    restored = restored.split(entity.placeholder).join(entity.originalValue);
  }
  return restored;
}

/**
 * Splits redacted text into plain and placeholder segments for interactive
 * highlighting in the RedactionDiff UI.
 */
export function segmentRedactedText(
  redactedText: string,
  entities: RedactedEntity[],
): TextSegment[] {
  const activeMap = new Map<string, RedactedEntity>();
  for (const entity of entities) {
    if (entity.enabled) {
      activeMap.set(entity.placeholder, entity);
    }
  }

  if (activeMap.size === 0) {
    return [{ text: redactedText }];
  }

  const tokenRegex = /(\[[A-Z_]+_\d+\])/g;
  const parts = redactedText.split(tokenRegex);
  const segments: TextSegment[] = [];

  for (const part of parts) {
    if (!part) continue;
    const matchedEntity = activeMap.get(part);
    if (matchedEntity) {
      segments.push({ text: part, entity: matchedEntity });
    } else {
      segments.push({ text: part });
    }
  }

  return segments;
}

import { describe, expect, it } from "vitest";
import { SAMPLE_DOCUMENTS } from "../sampleDocs";
import {
  applyRedactions,
  buildEntityCatalog,
  detectDeterministicEntities,
} from "../../services/privacy/regexGuard";

describe("SAMPLE_DOCUMENTS", () => {
  it("provides 4 realistic scenarios that trigger local deterministic masking", () => {
    expect(SAMPLE_DOCUMENTS).toHaveLength(4);

    for (const doc of SAMPLE_DOCUMENTS) {
      const candidates = detectDeterministicEntities(doc.content);
      const entities = buildEntityCatalog(candidates, doc.content);
      const { redactedText } = applyRedactions(doc.content, entities);

      expect(entities.length).toBeGreaterThanOrEqual(2);
      expect(redactedText).not.toBe(doc.content);
    }
  });
});

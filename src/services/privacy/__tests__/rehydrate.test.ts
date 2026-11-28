import { describe, expect, it } from "vitest";
import { rehydrateTextLocally, segmentRedactedText } from "../rehydrate";
import type { RedactedEntity } from "../../../types/privacy";

const SAMPLE_ENTITIES: RedactedEntity[] = [
  {
    id: "e1",
    placeholder: "[PERSON_1]",
    originalValue: "Priya Sharma",
    type: "PERSON",
    source: "on-device-ai",
    enabled: true,
  },
  {
    id: "e2",
    placeholder: "[EMAIL_1]",
    originalValue: "priya@acme.io",
    type: "EMAIL",
    source: "regex",
    enabled: true,
  },
  {
    id: "e3",
    placeholder: "[API_KEY_1]",
    originalValue: "sk_demo_secret",
    type: "API_KEY",
    source: "regex",
    enabled: false,
  },
];

describe("rehydrate", () => {
  it("restores enabled placeholders strictly in memory", () => {
    const rewrite = "Dear [PERSON_1], we sent an update to [EMAIL_1].";
    const restored = rehydrateTextLocally(rewrite, SAMPLE_ENTITIES);
    expect(restored).toBe("Dear Priya Sharma, we sent an update to priya@acme.io.");
  });

  it("does not replace disabled entities", () => {
    const rewrite = "Key [API_KEY_1] for [PERSON_1].";
    const restored = rehydrateTextLocally(rewrite, SAMPLE_ENTITIES);
    expect(restored).toBe("Key [API_KEY_1] for Priya Sharma.");
  });

  it("segments redacted text into plain text and entity pill tokens", () => {
    const segments = segmentRedactedText(
      "Hi [PERSON_1], check [EMAIL_1]!",
      SAMPLE_ENTITIES,
    );
    expect(segments).toEqual([
      { text: "Hi " },
      { text: "[PERSON_1]", entity: SAMPLE_ENTITIES[0] },
      { text: ", check " },
      { text: "[EMAIL_1]", entity: SAMPLE_ENTITIES[1] },
      { text: "!" },
    ]);
  });
});

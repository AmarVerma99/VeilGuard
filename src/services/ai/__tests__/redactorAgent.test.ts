import { beforeEach, describe, expect, it, vi } from "vitest";
import { InferenceSource } from "firebase/ai";

const mockGenerateContent = vi.fn();

vi.mock("../../firebase", () => ({
  ai: { mockAiInstance: true },
}));

vi.mock("../hybridClient", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../hybridClient")>();
  return {
    ...actual,
    createHybridGenerativeModel: vi.fn(() => ({
      generateContent: mockGenerateContent,
    })),
  };
});

import { runStage1Redaction } from "../redactorAgent";

describe("runStage1Redaction", () => {
  beforeEach(() => {
    mockGenerateContent.mockReset();
  });

  it("combines deterministic regex detection with on-device Gemini Nano entity extraction", async () => {
    mockGenerateContent.mockResolvedValue({
      response: {
        inferenceSource: InferenceSource.ON_DEVICE,
        text: () =>
          JSON.stringify({
            entities: [
              { value: "Priya Sharma", type: "PERSON" },
              { value: "Acme FinTech", type: "ORG" },
            ],
          }),
      },
    });

    const result = await runStage1Redaction({
      rawText:
        "Priya Sharma at Acme FinTech emailed priya@acme.io with sk_demo_1234567890abcdef.",
      customTerms: [],
      modePreference: "auto",
      cloudModelName: "gemini-2.5-flash",
      maxOnDeviceChars: 6000,
    });

    expect(result.stage1Engine).toBe("on-device");
    expect(result.redactedText).not.toContain("Priya Sharma");
    expect(result.redactedText).not.toContain("Acme FinTech");
    expect(result.redactedText).not.toContain("priya@acme.io");
    expect(result.redactedText).not.toContain("sk_demo_1234567890abcdef");
    expect(result.counts.PERSON).toBe(1);
    expect(result.counts.ORG).toBe(1);
    expect(result.counts.EMAIL).toBe(1);
    expect(result.counts.API_KEY).toBe(1);
  });

  it("falls back safely to local regex-only shield if AI model call throws", async () => {
    mockGenerateContent.mockRejectedValue(new Error("Offline and no Nano"));

    const result = await runStage1Redaction({
      rawText: "Secret key sk_demo_abcdef1234567890 for bob@example.com",
      customTerms: ["ProjectPhoenix"],
      modePreference: "auto",
      cloudModelName: "gemini-2.5-flash",
      maxOnDeviceChars: 6000,
    });

    expect(result.stage1Engine).toBe("regex-only");
    expect(result.aiWarning).toContain("deterministic regex shield");
    expect(result.redactedText).not.toContain("sk_demo_abcdef1234567890");
    expect(result.redactedText).not.toContain("bob@example.com");
  });
});

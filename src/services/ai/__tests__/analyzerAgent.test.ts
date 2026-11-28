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

import { runStage2Analysis } from "../analyzerAgent";

describe("runStage2Analysis", () => {
  beforeEach(() => {
    mockGenerateContent.mockReset();
  });

  it("returns normalized structured audit and tracks cloud inferenceSource", async () => {
    mockGenerateContent.mockResolvedValue({
      response: {
        inferenceSource: InferenceSource.IN_CLOUD,
        text: () =>
          JSON.stringify({
            riskLevel: "high",
            riskScore: 88,
            executiveSummary: "Leaked credential [API_KEY_1] detected in ticket.",
            findings: [
              {
                severity: "high",
                title: "Credential Exposure",
                detail: "Rotate [API_KEY_1] immediately.",
              },
            ],
            actionItems: ["Revoke [API_KEY_1]", "Notify [PERSON_1] at [EMAIL_1]"],
            safeRewrite: "Hello [PERSON_1], please rotate [API_KEY_1].",
          }),
      },
    });

    const result = await runStage2Analysis({
      redactedText: "Hello [PERSON_1], key [API_KEY_1], email [EMAIL_1]",
      category: "support",
      focus: "audit",
      modePreference: "auto",
      cloudModelName: "gemini-2.5-flash",
    });

    expect(result.stage2Engine).toBe("cloud");
    expect(result.analysis.riskLevel).toBe("high");
    expect(result.analysis.riskScore).toBe(88);
    expect(result.analysis.safeRewrite).toContain("[PERSON_1]");
  });

  it("handles on-device fallback inferenceSource when offline/local", async () => {
    mockGenerateContent.mockResolvedValue({
      response: {
        inferenceSource: InferenceSource.ON_DEVICE,
        text: () =>
          JSON.stringify({
            riskLevel: "low",
            riskScore: 15,
            executiveSummary: "Sanitized note summarized locally.",
            findings: [],
            actionItems: ["Review summary"],
            safeRewrite: "Summary for [PERSON_1].",
          }),
      },
    });

    const result = await runStage2Analysis({
      redactedText: "Note for [PERSON_1]",
      category: "healthcare",
      focus: "summary",
      modePreference: "prefer-on-device",
      cloudModelName: "gemini-2.5-flash",
    });

    expect(result.stage2Engine).toBe("on-device");
    expect(result.analysis.riskLevel).toBe("low");
  });

  it("returns graceful fallback report if inference fails", async () => {
    mockGenerateContent.mockRejectedValue(new Error("Network error"));

    const result = await runStage2Analysis({
      redactedText: "Sanitized [PERSON_1] text",
      category: "legal",
      focus: "audit",
      modePreference: "auto",
      cloudModelName: "gemini-2.5-flash",
    });

    expect(result.stage2Engine).toBe("offline-unavailable");
    expect(result.warning).toContain("Network error");
    expect(result.analysis.safeRewrite).toBe("Sanitized [PERSON_1] text");
  });
});

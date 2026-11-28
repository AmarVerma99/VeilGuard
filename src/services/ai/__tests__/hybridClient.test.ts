import { describe, expect, it } from "vitest";
import { InferenceMode, InferenceSource } from "firebase/ai";
import {
  extractJsonObject,
  mapInferenceSource,
  resolveInferenceMode,
} from "../hybridClient";

describe("hybridClient helpers", () => {
  it("maps user mode preferences to Firebase AI Logic InferenceMode", () => {
    expect(resolveInferenceMode("auto", "redaction")).toBe(
      InferenceMode.PREFER_ON_DEVICE,
    );
    expect(resolveInferenceMode("auto", "analysis")).toBe(
      InferenceMode.PREFER_IN_CLOUD,
    );
    expect(resolveInferenceMode("prefer-on-device", "analysis")).toBe(
      InferenceMode.PREFER_ON_DEVICE,
    );
    expect(resolveInferenceMode("only-on-device", "redaction")).toBe(
      InferenceMode.ONLY_ON_DEVICE,
    );
    expect(resolveInferenceMode("only-cloud", "redaction")).toBe(
      InferenceMode.ONLY_IN_CLOUD,
    );
  });

  it("maps Firebase InferenceSource cleanly", () => {
    expect(mapInferenceSource(InferenceSource.ON_DEVICE, "cloud")).toBe(
      "on-device",
    );
    expect(mapInferenceSource(InferenceSource.IN_CLOUD, "on-device")).toBe(
      "cloud",
    );
    expect(mapInferenceSource(undefined, "on-device")).toBe("on-device");
  });

  it("extracts JSON even when wrapped in markdown fences or prose", () => {
    const fenced = '```json\n{"riskLevel":"high","riskScore":82}\n```';
    expect(extractJsonObject<{ riskLevel: string; riskScore: number }>(fenced))
      .toEqual({ riskLevel: "high", riskScore: 82 });

    const withProse = 'Result below:\n{"entities":[{"value":"Alice","type":"PERSON"}]}\nDone.';
    expect(
      extractJsonObject<{ entities: Array<{ value: string; type: string }> }>(
        withProse,
      ),
    ).toEqual({ entities: [{ value: "Alice", type: "PERSON" }] });
  });
});

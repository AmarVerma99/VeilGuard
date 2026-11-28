import { describe, expect, it } from "vitest";
import {
  applyRedactions,
  buildEntityCatalog,
  detectDeterministicEntities,
} from "../regexGuard";

describe("regexGuard", () => {
  it("detects emails, phones, SSNs, IPs, API keys, and custom terms locally", () => {
    const sample = [
      "Contact: alice.smith@example.com or +1-415-555-0199.",
      "SSN: 123-45-6789 | Server: 10.24.18.9",
      "Token: sk_demo_998877665544332211",
      "Project: HeliosX",
    ].join("\n");

    const candidates = detectDeterministicEntities(sample, ["HeliosX"]);
    const entities = buildEntityCatalog(candidates, sample);
    const { redactedText, counts } = applyRedactions(sample, entities);

    expect(redactedText).not.toContain("alice.smith@example.com");
    expect(redactedText).not.toContain("+1-415-555-0199");
    expect(redactedText).not.toContain("123-45-6789");
    expect(redactedText).not.toContain("10.24.18.9");
    expect(redactedText).not.toContain("sk_demo_998877665544332211");
    expect(redactedText).not.toContain("HeliosX");

    expect(counts.EMAIL).toBe(1);
    expect(counts.PHONE).toBe(1);
    expect(counts.SSN).toBe(1);
    expect(counts.IP_ADDRESS).toBe(1);
    expect(counts.API_KEY).toBe(1);
    expect(counts.CUSTOM).toBe(1);
  });

  it("prefers deterministic/manual source over AI detection for identical text", () => {
    const text = "Email bob@company.io for access.";
    const entities = buildEntityCatalog(
      [
        { value: "bob@company.io", type: "PERSON", source: "on-device-ai" },
        { value: "bob@company.io", type: "EMAIL", source: "regex" },
      ],
      text,
    );

    expect(entities).toHaveLength(1);
    expect(entities[0].type).toBe("EMAIL");
    expect(entities[0].source).toBe("regex");
    expect(entities[0].placeholder).toBe("[EMAIL_1]");
  });

  it("supports toggling individual entities off without disturbing others", () => {
    const text = "User alice@example.com on 192.168.1.10";
    const entities = buildEntityCatalog(detectDeterministicEntities(text), text);
    const toggled = entities.map((e) =>
      e.type === "IP_ADDRESS" ? { ...e, enabled: false } : e,
    );

    const { redactedText, counts } = applyRedactions(text, toggled);
    expect(redactedText).not.toContain("alice@example.com");
    expect(redactedText).toContain("192.168.1.10");
    expect(counts.EMAIL).toBe(1);
    expect(counts.IP_ADDRESS).toBeUndefined();
  });
});

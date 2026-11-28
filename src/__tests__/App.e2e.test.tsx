import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// Keep App E2E UI test deterministic regardless of local .env.local credentials
vi.mock("../services/firebase", () => ({
  app: null,
  ai: null,
  auth: null,
  db: null,
  appCheck: null,
  remoteConfig: null,
  appCheckStatus: "not-configured",
  isFirebaseConfigured: false,
  DEFAULT_REMOTE_CONFIG: {
    cloudModelName: "gemini-2.5-flash",
    preferOnDeviceRedaction: true,
    maxOnDeviceChars: 6000,
    defaultAnalysisFocus: "audit",
    source: "default",
  },
  loadRemoteAppConfig: vi.fn().mockResolvedValue({
    cloudModelName: "gemini-2.5-flash",
    preferOnDeviceRedaction: true,
    maxOnDeviceChars: 6000,
    defaultAnalysisFocus: "audit",
    source: "default",
  }),
  getFirebaseProjectInfo: vi.fn().mockReturnValue({
    configured: false,
    projectId: "unconfigured",
    appCheckStatus: "not-configured",
  }),
  signInWithGoogle: vi.fn(),
  signInAsGuest: vi.fn(),
  signOutUser: vi.fn(),
}));

import App from "../App";

// Keep clipboard interactions safe in jsdom
Object.assign(navigator, {
  clipboard: {
    writeText: vi.fn().mockResolvedValue(undefined),
  },
});

describe("VeilGuard App E2E UI Flows", () => {
  it("renders workspace, switches sample presets, masks custom terms locally, inspects cloud payload, toggles entities, and opens modals", async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. Verify core header & workbench render
    expect(screen.getByText("VeilGuard")).toBeInTheDocument();
    expect(screen.getByText("1. Sensitive Source Document")).toBeInTheDocument();
    expect(screen.getByText("2. Local Redaction Shield Preview")).toBeInTheDocument();
    expect(
      screen.getByText("3. Hybrid Deep Analysis & Local Re-Hydration"),
    ).toBeInTheDocument();

    // 2. Switch to Patient Intake sample
    await user.click(screen.getByRole("button", { name: "Patient Intake" }));
    expect(
      screen.getByDisplayValue("Cardiology Follow-up Note"),
    ).toBeInTheDocument();

    // 3. Add custom keyword "Lisinopril"
    const customInput = screen.getByPlaceholderText(
      /Add custom term or project codename/i,
    );
    await user.type(customInput, "Lisinopril");
    await user.click(screen.getByRole("button", { name: /Mask Term/i }));
    expect(screen.getByText("Lisinopril")).toBeInTheDocument();

    // 4. Run full Shield & Analyze pipeline (local regex + unconfigured Stage 2 fallback)
    await user.click(screen.getByRole("button", { name: /Shield & Analyze/i }));

    // Telemetry updates to prove 0 raw PII bytes sent
    expect(
      await screen.findByText("Raw PII Sent to Cloud: 0 bytes"),
    ).toBeInTheDocument();
    expect(screen.getByText("Local Regex Guardrail")).toBeInTheDocument();

    // Masked entity pills appear in RedactionDiff
    expect(screen.getAllByText("[SSN_1]").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("[EMAIL_1]").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("[CUSTOM_1]").length).toBeGreaterThanOrEqual(1);

    // 5. Open Cloud Payload Proof Inspector modal and verify raw SSN is absent
    await user.click(
      screen.getByRole("button", { name: /Inspect Cloud Payload/i }),
    );
    const payloadDialog = screen.getByRole("dialog", {
      name: /Cloud Payload Proof Inspector/i,
    });
    expect(payloadDialog).toBeInTheDocument();
    const modalPre = payloadDialog.querySelector("pre");
    expect(modalPre?.textContent).not.toContain("123-45-6789");
    expect(modalPre?.textContent).not.toContain("mvance78@mail.com");
    expect(modalPre?.textContent).toContain("[SSN_1]");

    // Close modal via Escape key
    await user.keyboard("{Escape}");
    expect(
      screen.queryByText("Cloud Payload Proof Inspector"),
    ).not.toBeInTheDocument();

    // 6. Toggle an entity pill off and verify masking count decreases
    const entitySummaryBefore = screen.getByText(/Detected Entities \(/i);
    expect(entitySummaryBefore.textContent).toContain("5/5 masked");

    const ssnButtons = screen.getAllByRole("button", { name: /\[SSN_1\]/i });
    await user.click(ssnButtons[ssnButtons.length - 1]);
    expect(screen.getByText(/Detected Entities \(4\/5 masked/i)).toBeInTheDocument();

    // Toggle back on
    await user.click(ssnButtons[ssnButtons.length - 1]);
    expect(screen.getByText(/Detected Entities \(5\/5 masked/i)).toBeInTheDocument();

    // 7. Open System Diagnostics modal and close via Escape
    await user.click(screen.getByRole("button", { name: /System/i }));
    expect(
      screen.getByText("Firebase & Hybrid AI System Diagnostics"),
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(
      screen.queryByText("Firebase & Hybrid AI System Diagnostics"),
    ).not.toBeInTheDocument();

    // 8. Open Audits History drawer and close via Escape
    await user.click(screen.getByRole("button", { name: /Audits/i }));
    const drawerHeading = screen.getByText("Sanitized Audit History (Firestore)");
    expect(drawerHeading).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(
      screen.queryByText("Sanitized Audit History (Firestore)"),
    ).not.toBeInTheDocument();

    // 9. Clear textarea via Clear button
    const clearBtn = screen.getByRole("button", { name: /Clear/i });
    await user.click(clearBtn);
    const textarea = screen.getByPlaceholderText(/Paste sensitive notes/i);
    expect(textarea).toHaveValue("");
    expect(
      within(screen.getByRole("button", { name: /Shield & Analyze/i }).parentElement!).getByRole(
        "button",
        { name: /Shield & Analyze/i },
      ),
    ).toBeDisabled();
  });
});

import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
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

Object.assign(navigator, {
  clipboard: {
    writeText: vi.fn().mockResolvedValue(undefined),
  },
});

describe("VeilGuard App E2E UI Flows", () => {
  it("guides user through 3-step pipeline, tabs, payload proof, entity toggle, simulated offline, and clean clear", async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. Verify 3-step visual pipeline & dual columns
    expect(screen.getByText("VeilGuard")).toBeInTheDocument();
    expect(screen.getByText("1. Local Privacy Shield")).toBeInTheDocument();
    expect(screen.getByText("2. Deep Risk Analysis")).toBeInTheDocument();
    expect(screen.getByText("3. Re-Hydrate & Save")).toBeInTheDocument();
    expect(
      screen.getByText("Input Document (Stays Local First)"),
    ).toBeInTheDocument();

    // 2. Switch to Patient Intake sample
    await user.click(screen.getByRole("button", { name: "Patient Intake" }));
    expect(
      screen.getByDisplayValue("Cardiology Follow-up Note"),
    ).toBeInTheDocument();

    // 3. Add custom keyword "Lisinopril"
    const customInput = screen.getByLabelText("Custom keyword to hide");
    await user.type(customInput, "Lisinopril");
    await user.click(screen.getByRole("button", { name: /Mask Term/i }));
    expect(screen.getByText("Lisinopril")).toBeInTheDocument();

    // 4. Run full Protect Locally & Analyze pipeline
    await user.click(
      screen.getByRole("button", { name: /Protect Locally & Analyze/i }),
    );

    expect(
      await screen.findByText("Raw PII Sent to Cloud: 0 bytes"),
    ).toBeInTheDocument();
    expect(screen.getByText("Local Regex Guardrail")).toBeInTheDocument();
    expect(screen.getByText(/See what was hidden/i)).toBeInTheDocument();

    // 5. Switch to Privacy Shield Diff tab via link and toggle an entity pill
    await user.click(screen.getByText(/See what was hidden/i));
    expect(screen.getByText(/Detected Entities \(5\/5 masked/i)).toBeInTheDocument();

    const ssnButtons = screen.getAllByRole("button", { name: /\[SSN_1\]/i });
    await user.click(ssnButtons[ssnButtons.length - 1]);
    expect(screen.getByText(/Detected Entities \(4\/5 masked/i)).toBeInTheDocument();
    await user.click(ssnButtons[ssnButtons.length - 1]);
    expect(screen.getByText(/Detected Entities \(5\/5 masked/i)).toBeInTheDocument();

    // Inspect Cloud Payload modal from Privacy Shield Diff tab
    await user.click(
      screen.getByRole("button", { name: /Inspect Cloud Payload/i }),
    );
    const payloadDialog = screen.getByRole("dialog", {
      name: /Cloud Payload Proof Inspector/i,
    });
    expect(payloadDialog.querySelector("pre")?.textContent).not.toContain(
      "123-45-6789",
    );
    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("dialog", { name: /Cloud Payload Proof Inspector/i }),
    ).not.toBeInTheDocument();

    // 6. Switch to Cloud Payload Proof tab and verify side-by-side proof
    await user.click(
      screen.getByRole("button", { name: /Cloud Payload Proof/i }),
    );
    expect(
      screen.getByText("Stayed Strictly in Browser RAM"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Exact Payload Sent to Cloud Gemini"),
    ).toBeInTheDocument();

    // 7. Toggle Simulated Offline mode
    await user.click(screen.getByRole("button", { name: "Online" }));
    expect(
      screen.getByRole("button", { name: "Simulated Offline" }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Simulated Offline" }),
    );

    // 8. Open System modal and Audits drawer
    await user.click(screen.getByRole("button", { name: /System/i }));
    expect(
      screen.getByRole("dialog", {
        name: /Firebase and Hybrid AI System Diagnostics/i,
      }),
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");

    await user.click(screen.getByRole("button", { name: /Audits/i }));
    expect(
      screen.getByRole("dialog", { name: /Sanitized Audit History/i }),
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");

    // 9. Clear everything cleanly (including title & outputs)
    await user.click(screen.getByRole("button", { name: /Clear/i }));
    expect(screen.getByLabelText("Document Title")).toHaveValue("");
    expect(
      screen.getByLabelText("Sensitive source document text"),
    ).toHaveValue("");
    expect(
      screen.getByRole("button", { name: /Protect Locally & Analyze/i }),
    ).toBeDisabled();
  });
});

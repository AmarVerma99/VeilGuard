import { useState } from "react";
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Lock,
  LockOpen,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { rehydrateTextLocally } from "../services/privacy/rehydrate";
import type { AnalysisResult, RedactedEntity } from "../types/privacy";

interface AnalysisPanelProps {
  analysis: AnalysisResult | null;
  entities: RedactedEntity[];
  maskedCount: number;
  warning?: string;
  rehydrate: boolean;
  onToggleRehydrate: (next: boolean) => void;
  isSaving: boolean;
  savedId: string | null;
  canSaveToCloud: boolean;
  firebaseConfigured: boolean;
  onSaveAudit: () => void;
  onGuestAndSave: () => void;
  onJumpToShield: () => void;
}

const RISK_STYLES: Record<AnalysisResult["riskLevel"], string> = {
  low: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  medium: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  high: "border-orange-500/40 bg-orange-500/15 text-orange-300",
  critical: "border-rose-500/40 bg-rose-500/15 text-rose-300",
};

const RISK_BAR_COLORS: Record<AnalysisResult["riskLevel"], string> = {
  low: "bg-emerald-500",
  medium: "bg-amber-500",
  high: "bg-orange-500",
  critical: "bg-rose-500",
};

export function AnalysisPanel({
  analysis,
  entities,
  maskedCount,
  warning,
  rehydrate,
  onToggleRehydrate,
  isSaving,
  savedId,
  canSaveToCloud,
  firebaseConfigured,
  onSaveAudit,
  onGuestAndSave,
  onJumpToShield,
}: AnalysisPanelProps) {
  const [copied, setCopied] = useState(false);

  const displayedRewrite = analysis
    ? rehydrate
      ? rehydrateTextLocally(analysis.safeRewrite, entities)
      : analysis.safeRewrite
    : "";

  const handleCopy = async () => {
    if (!displayedRewrite) return;
    await navigator.clipboard.writeText(displayedRewrite);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = (ext: "md" | "txt") => {
    if (!analysis) return;
    const report = [
      `# VeilGuard Sanitized Audit Report`,
      `Risk Level: ${analysis.riskLevel.toUpperCase()} (${analysis.riskScore}/100)`,
      ``,
      `## Executive Summary`,
      analysis.executiveSummary,
      ``,
      `## Findings`,
      ...analysis.findings.map(
        (f) => `- [${f.severity.toUpperCase()}] ${f.title}: ${f.detail}`,
      ),
      ``,
      `## Action Items`,
      ...analysis.actionItems.map((item) => `- [ ] ${item}`),
      ``,
      `## Safe Rewrite (${rehydrate ? "Re-Hydrated Locally" : "Redacted"})`,
      displayedRewrite,
    ].join("\n");

    const mime = ext === "md" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8";
    const blob = new Blob([report], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `veilguard-report.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-3.5">
      {warning && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          {warning}
        </div>
      )}

      {analysis ? (
        <div className="space-y-4">
          {maskedCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
              <span>
                <strong>{maskedCount}</strong> sensitive item{maskedCount === 1 ? "" : "s"} masked locally before cloud analysis.
              </span>
              <button
                type="button"
                onClick={onJumpToShield}
                className="font-semibold text-emerald-300 underline-offset-2 hover:underline"
              >
                See what was hidden →
              </button>
            </div>
          )}

          {/* Risk Score Meter + Save/Export Controls */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="h-5 w-5 text-sky-400" />
                <div>
                  <div className="text-[11px] text-slate-400">
                    Privacy &amp; Security Risk Score
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-white">
                      {analysis.riskScore} / 100
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${RISK_STYLES[analysis.riskLevel]}`}
                    >
                      {analysis.riskLevel} risk
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleDownload("md")}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>.md</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload("txt")}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>.txt</span>
                </button>

                {canSaveToCloud ? (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={onSaveAudit}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-sky-500 disabled:opacity-50"
                  >
                    {savedId ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Saved to Firestore</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        <span>{isSaving ? "Saving..." : "Save Audit"}</span>
                      </>
                    )}
                  </button>
                ) : firebaseConfigured ? (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={onGuestAndSave}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-sky-500"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    <span>Guest Sign-In &amp; Save</span>
                  </button>
                ) : null}
              </div>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${RISK_BAR_COLORS[analysis.riskLevel]}`}
                style={{ width: `${Math.max(4, analysis.riskScore)}%` }}
              />
            </div>
          </div>

          {/* Executive Summary */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Executive Summary
            </h3>
            <p className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs leading-relaxed text-slate-200">
              {analysis.executiveSummary}
            </p>
          </div>

          {/* Findings */}
          {analysis.findings.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Key Risks &amp; Findings
              </h3>
              <div className="space-y-2">
                {analysis.findings.map((finding, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-800 bg-slate-950/60 p-3"
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                        <AlertTriangle
                          className={`h-3.5 w-3.5 ${
                            finding.severity === "high"
                              ? "text-rose-400"
                              : finding.severity === "medium"
                                ? "text-amber-400"
                                : "text-emerald-400"
                          }`}
                        />
                        {finding.title}
                      </span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase text-slate-300">
                        {finding.severity}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-400">
                      {finding.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Items */}
          {analysis.actionItems.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Recommended Next Steps
              </h3>
              <ul className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                {analysis.actionItems.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-xs text-slate-200"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Safe Rewrite + Local Re-Hydration */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Safe Rewrite
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {entities.length > 0 && (
                  <div className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => onToggleRehydrate(false)}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition ${
                        !rehydrate
                          ? "bg-slate-800 text-white"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      <Lock className="h-3 w-3" />
                      <span>Masked Tokens</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleRehydrate(true)}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition ${
                        rehydrate
                          ? "bg-purple-600/30 text-purple-200"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      <LockOpen className="h-3 w-3" />
                      <span>Re-Hydrate Locally</span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>

            <div className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-xs leading-relaxed text-slate-200">
              {displayedRewrite}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-950/50 p-6 text-center">
          <Sparkles className="mb-3 h-8 w-8 text-emerald-400/70" />
          <h3 className="text-sm font-semibold text-white">
            Ready to Shield &amp; Analyze
          </h3>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-400">
            Click <strong className="text-emerald-400">Protect Locally &amp; Analyze</strong> on the left to watch VeilGuard:
          </p>
          <ol className="mt-3 space-y-1.5 text-left text-xs text-slate-300">
            <li>1. Mask names, emails, SSNs &amp; API keys on your device.</li>
            <li>2. Send only safe bracketed tokens to Cloud Gemini.</li>
            <li>3. Generate a risk audit &amp; rewrite you can restore locally.</li>
          </ol>
        </div>
      )}
    </div>
  );
}

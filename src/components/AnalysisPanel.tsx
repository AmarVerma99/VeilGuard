import { useState } from "react";
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Copy,
  Download,
  LockOpen,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { rehydrateTextLocally } from "../services/privacy/rehydrate";
import type { AnalysisResult, RedactedEntity } from "../types/privacy";

interface AnalysisPanelProps {
  analysis: AnalysisResult | null;
  entities: RedactedEntity[];
  warning?: string;
  isSaving: boolean;
  savedId: string | null;
  canSaveToCloud: boolean;
  onSaveAudit: () => void;
}

const RISK_STYLES: Record<AnalysisResult["riskLevel"], string> = {
  low: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  medium: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  high: "border-orange-500/40 bg-orange-500/15 text-orange-300",
  critical: "border-rose-500/40 bg-rose-500/15 text-rose-300",
};

export function AnalysisPanel({
  analysis,
  entities,
  warning,
  isSaving,
  savedId,
  canSaveToCloud,
  onSaveAudit,
}: AnalysisPanelProps) {
  const [rehydrate, setRehydrate] = useState(false);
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

  const handleDownload = () => {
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

    const blob = new Blob([report], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "veilguard-report.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">
            3. Hybrid Deep Analysis &amp; Local Re-Hydration
          </h2>
          <p className="text-xs text-slate-400">
            Generated from sanitized text only; restore names locally on demand
          </p>
        </div>

        {analysis && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export</span>
            </button>
            <button
              type="button"
              disabled={!canSaveToCloud || isSaving}
              onClick={onSaveAudit}
              title={
                canSaveToCloud
                  ? "Save sanitized report to Firestore"
                  : "Sign in (or use Guest Mode) to save sanitized audits to Firestore"
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {savedId ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  <span>{isSaving ? "Saving..." : "Save Audit"}</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {warning && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          {warning}
        </div>
      )}

      {analysis ? (
        <div className="space-y-4">
          {/* Risk Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="h-5 w-5 text-sky-400" />
              <div>
                <div className="text-xs text-slate-400">Overall Privacy &amp; Risk</div>
                <div className="text-sm font-semibold text-white">
                  Score: {analysis.riskScore} / 100
                </div>
              </div>
            </div>
            <span
              className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase ${RISK_STYLES[analysis.riskLevel]}`}
            >
              {analysis.riskLevel} risk
            </span>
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
                Key Findings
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
                Recommended Action Items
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
              <div className="flex items-center gap-2">
                {entities.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setRehydrate((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      rehydrate
                        ? "border-purple-500/40 bg-purple-500/15 text-purple-200"
                        : "border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
                    }`}
                  >
                    <LockOpen className="h-3.5 w-3.5" />
                    <span>
                      {rehydrate ? "Showing Re-Hydrated (RAM)" : "Re-Hydrate Locally"}
                    </span>
                  </button>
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

            <div className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs leading-relaxed text-slate-200">
              {displayedRewrite}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-950/50 p-8 text-center">
          <Sparkles className="mb-3 h-8 w-8 text-slate-600" />
          <h3 className="text-sm font-medium text-slate-300">
            Ready for Hybrid Privacy Analysis
          </h3>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            Select a sample scenario or paste your own text, then click{" "}
            <strong className="text-emerald-400">Shield &amp; Analyze</strong> to mask PII locally and run cloud risk auditing.
          </p>
        </div>
      )}
    </section>
  );
}

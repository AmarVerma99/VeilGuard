import { ArrowRight, CheckCircle2, Cloud, Cpu, LockOpen, ShieldCheck } from "lucide-react";
import type { AnalysisResult, TelemetryData } from "../types/privacy";

interface PipelineStepperProps {
  hasRedaction: boolean;
  maskedCount: number;
  isRunningStage1: boolean;
  isRunningStage2: boolean;
  analysis: AnalysisResult | null;
  telemetry: TelemetryData | null;
  rehydrated: boolean;
}

export function PipelineStepper({
  hasRedaction,
  maskedCount,
  isRunningStage1,
  isRunningStage2,
  analysis,
  telemetry,
  rehydrated,
}: PipelineStepperProps) {
  const step1Done = hasRedaction && !isRunningStage1;
  const step2Done = Boolean(analysis) && !isRunningStage2;

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-gradient-to-r from-slate-900/95 via-slate-900/80 to-slate-900/95 p-3.5 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-300">
          <strong className="text-emerald-300">How VeilGuard protects you:</strong>{" "}
          Private details are masked <strong>inside your browser first</strong>, only safe placeholders go to{" "}
          <strong>Cloud Gemini</strong> for analysis, and original names can be restored locally.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
        {/* Step 1 */}
        <div
          className={`flex items-start gap-3 rounded-xl border p-3 transition ${
            isRunningStage1
              ? "border-emerald-400/60 bg-emerald-500/10"
              : step1Done
                ? "border-emerald-500/40 bg-emerald-500/5"
                : "border-slate-800 bg-slate-950/60"
          }`}
        >
          <div
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
              step1Done || isRunningStage1
                ? "bg-emerald-500/20 text-emerald-300"
                : "bg-slate-800 text-slate-400"
            }`}
          >
            {step1Done ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Cpu className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-white">
                1. Local Privacy Shield
              </span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                On-Device
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {isRunningStage1
                ? "Scanning for PII & secrets locally..."
                : step1Done
                  ? `${maskedCount} sensitive item${maskedCount === 1 ? "" : "s"} masked (${telemetry?.stage1LatencyMs ?? 0} ms)`
                  : "Masks names, emails, SSNs & API keys in RAM"}
            </p>
          </div>
        </div>

        {/* Step 2 */}
        <div
          className={`flex items-start gap-3 rounded-xl border p-3 transition ${
            isRunningStage2
              ? "border-sky-400/60 bg-sky-500/10"
              : step2Done
                ? "border-sky-500/40 bg-sky-500/5"
                : "border-slate-800 bg-slate-950/60"
          }`}
        >
          <div
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
              step2Done || isRunningStage2
                ? "bg-sky-500/20 text-sky-300"
                : "bg-slate-800 text-slate-400"
            }`}
          >
            {step2Done ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Cloud className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-white">
                2. Deep Risk Analysis
              </span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                {telemetry?.stage2Engine === "on-device" ? "On-Device" : "Cloud Gemini"}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {isRunningStage2
                ? "Analyzing masked placeholders..."
                : step2Done && analysis
                  ? `Risk Score ${analysis.riskScore}/100 (${telemetry?.stage2LatencyMs ?? 0} ms)`
                  : "Audits masked text only — zero raw PII sent"}
            </p>
          </div>
        </div>

        {/* Step 3 */}
        <div
          className={`flex items-start gap-3 rounded-xl border p-3 transition ${
            rehydrated && step2Done
              ? "border-purple-500/40 bg-purple-500/10"
              : step2Done
                ? "border-slate-700 bg-slate-950/80"
                : "border-slate-800 bg-slate-950/60"
          }`}
        >
          <div
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
              rehydrated && step2Done
                ? "bg-purple-500/20 text-purple-300"
                : step2Done
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-slate-800 text-slate-400"
            }`}
          >
            {rehydrated ? (
              <LockOpen className="h-4 w-4" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-semibold text-white">
                3. Re-Hydrate &amp; Save
              </span>
              <ArrowRight className="h-3 w-3 text-slate-500" />
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {step2Done
                ? rehydrated
                  ? "Original names restored in browser RAM"
                  : "Ready to restore names locally or save audit"
                : "Restore real names locally & export safely"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

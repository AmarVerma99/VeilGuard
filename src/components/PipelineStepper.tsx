import { Check, ChevronRight } from "lucide-react";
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
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
      <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-3">
        {/* Step 1 */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                step1Done
                  ? "bg-teal-700 text-white"
                  : isRunningStage1
                    ? "bg-teal-100 text-teal-800 ring-2 ring-teal-500/40"
                    : "bg-slate-100 text-slate-600"
              }`}
            >
              {step1Done ? <Check className="h-3.5 w-3.5" /> : "1"}
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-900">
                1. Local Privacy Shield
              </div>
              <div className="text-[11px] text-slate-500">
                {isRunningStage1
                  ? "Scanning on device..."
                  : step1Done
                    ? `${maskedCount} masked on device (${telemetry?.stage1LatencyMs ?? 0} ms)`
                    : "Hide names, SSNs, emails & keys locally"}
              </div>
            </div>
          </div>
          <ChevronRight className="hidden h-4 w-4 shrink-0 text-slate-300 md:block" />
        </div>

        {/* Step 2 */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                step2Done
                  ? "bg-blue-600 text-white"
                  : isRunningStage2
                    ? "bg-blue-100 text-blue-800 ring-2 ring-blue-500/40"
                    : "bg-slate-100 text-slate-600"
              }`}
            >
              {step2Done ? <Check className="h-3.5 w-3.5" /> : "2"}
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-900">
                2. Deep Risk Analysis
              </div>
              <div className="text-[11px] text-slate-500">
                {isRunningStage2
                  ? "Analyzing masked tokens..."
                  : step2Done && analysis
                    ? `Risk ${analysis.riskScore}/100 via ${telemetry?.stage2Engine === "on-device" ? "Nano" : "Cloud Gemini"}`
                    : "Only safe placeholders go to Cloud AI"}
              </div>
            </div>
          </div>
          <ChevronRight className="hidden h-4 w-4 shrink-0 text-slate-300 md:block" />
        </div>

        {/* Step 3 */}
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
              rehydrated && step2Done
                ? "bg-slate-900 text-white"
                : step2Done
                  ? "bg-slate-200 text-slate-800"
                  : "bg-slate-100 text-slate-600"
            }`}
          >
            3
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-900">
              3. Re-Hydrate &amp; Save
            </div>
            <div className="text-[11px] text-slate-500">
              {step2Done
                ? rehydrated
                  ? "Real names restored in browser RAM"
                  : "Restore names locally or save audit"
                : "Export or save sanitized report"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

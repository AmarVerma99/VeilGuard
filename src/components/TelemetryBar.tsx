import { Cloud, Cpu, Lock, ShieldAlert, ShieldCheck, Zap } from "lucide-react";
import type { Stage1Engine, Stage2Engine, TelemetryData } from "../types/privacy";

interface TelemetryBarProps {
  telemetry: TelemetryData | null;
  maskedCount: number;
  isRunningStage1: boolean;
  isRunningStage2: boolean;
}

function renderStage1Badge(engine: Stage1Engine) {
  if (engine === "on-device") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
        <Cpu className="h-3 w-3" />
        On-Device (Gemini Nano)
      </span>
    );
  }
  if (engine === "regex-only") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
        <Lock className="h-3 w-3" />
        Local Regex Guardrail
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-800 ring-1 ring-blue-200">
      <Cloud className="h-3 w-3" />
      Cloud Fallback
    </span>
  );
}

function renderStage2Badge(engine: Stage2Engine) {
  if (engine === "cloud") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-800 ring-1 ring-blue-200">
        <Cloud className="h-3 w-3" />
        Cloud Gemini
      </span>
    );
  }
  if (engine === "on-device") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
        <Cpu className="h-3 w-3" />
        On-Device Fallback
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
      <ShieldAlert className="h-3 w-3" />
      Offline / Skipped
    </span>
  );
}

export function TelemetryBar({
  telemetry,
  maskedCount,
  isRunningStage1,
  isRunningStage2,
}: TelemetryBarProps) {
  const stage1ProtectedLocally =
    telemetry?.stage1Engine === "on-device" ||
    telemetry?.stage1Engine === "regex-only";

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-slate-500">Stage 1:</span>
            {isRunningStage1 ? (
              <span className="animate-pulse font-medium text-teal-700">
                Masking locally...
              </span>
            ) : telemetry ? (
              <>
                {renderStage1Badge(telemetry.stage1Engine)}
                <span className="inline-flex items-center gap-0.5 text-slate-500">
                  <Zap className="h-3 w-3 text-amber-500" />
                  {telemetry.stage1LatencyMs} ms
                </span>
              </>
            ) : (
              <span className="text-slate-500">Ready</span>
            )}
          </div>

          <span className="hidden text-slate-300 sm:inline">•</span>

          <div className="flex items-center gap-1.5">
            <span className="font-medium text-slate-500">Stage 2:</span>
            {isRunningStage2 ? (
              <span className="animate-pulse font-medium text-blue-700">
                Running analysis...
              </span>
            ) : telemetry && telemetry.stage2LatencyMs > 0 ? (
              <>
                {renderStage2Badge(telemetry.stage2Engine)}
                <span className="inline-flex items-center gap-0.5 text-slate-500">
                  <Zap className="h-3 w-3 text-amber-500" />
                  {telemetry.stage2LatencyMs} ms
                </span>
              </>
            ) : (
              <span className="text-slate-500">Waiting</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-slate-600">
            Masked: <strong className="text-slate-900">{maskedCount}</strong>
          </span>
          {telemetry && (
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium ${
                stage1ProtectedLocally
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              {stage1ProtectedLocally
                ? "Raw PII Sent to Cloud: 0 bytes"
                : "Cloud Fallback Used for Stage 1"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

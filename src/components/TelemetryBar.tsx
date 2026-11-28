import { Cloud, Cpu, Lock, ShieldAlert, Zap } from "lucide-react";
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
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/30">
        <Cpu className="h-3 w-3" />
        On-Device (Gemini Nano)
      </span>
    );
  }
  if (engine === "regex-only") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-300 ring-1 ring-amber-500/30">
        <Lock className="h-3 w-3" />
        Local Regex Guardrail
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/15 px-2 py-0.5 text-xs font-medium text-sky-300 ring-1 ring-sky-500/30">
      <Cloud className="h-3 w-3" />
      Cloud Fallback
    </span>
  );
}

function renderStage2Badge(engine: Stage2Engine) {
  if (engine === "cloud") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/15 px-2 py-0.5 text-xs font-medium text-sky-300 ring-1 ring-sky-500/30">
        <Cloud className="h-3 w-3" />
        Cloud Gemini
      </span>
    );
  }
  if (engine === "on-device") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/30">
        <Cpu className="h-3 w-3" />
        On-Device Fallback
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-slate-700/60 px-2 py-0.5 text-xs font-medium text-slate-300">
      <ShieldAlert className="h-3 w-3" />
      Pending / Unavailable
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
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-400">Stage 1 · Redact:</span>
            {isRunningStage1 ? (
              <span className="animate-pulse text-emerald-300">
                Running local shield...
              </span>
            ) : telemetry ? (
              <>
                {renderStage1Badge(telemetry.stage1Engine)}
                <span className="inline-flex items-center gap-0.5 text-slate-400">
                  <Zap className="h-3 w-3 text-amber-400" />
                  {telemetry.stage1LatencyMs} ms
                </span>
              </>
            ) : (
              <span className="text-slate-500">Ready</span>
            )}
          </div>

          <span className="hidden text-slate-700 sm:inline">|</span>

          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-400">Stage 2 · Analyze:</span>
            {isRunningStage2 ? (
              <span className="animate-pulse text-sky-300">
                Analyzing sanitized text...
              </span>
            ) : telemetry && telemetry.stage2LatencyMs > 0 ? (
              <>
                {renderStage2Badge(telemetry.stage2Engine)}
                <span className="inline-flex items-center gap-0.5 text-slate-400">
                  <Zap className="h-3 w-3 text-amber-400" />
                  {telemetry.stage2LatencyMs} ms
                </span>
              </>
            ) : (
              <span className="text-slate-500">Awaiting analysis</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-slate-300">
            Entities Masked:{" "}
            <strong className="text-emerald-400">{maskedCount}</strong>
          </span>
          {telemetry && (
            <span
              className={`rounded-md border px-2.5 py-1 font-medium ${
                stage1ProtectedLocally
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-300"
              }`}
            >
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

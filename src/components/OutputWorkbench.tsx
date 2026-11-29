import { FileSearch, Shield, ShieldCheck } from "lucide-react";
import { AnalysisPanel } from "./AnalysisPanel";
import { PayloadProofView } from "./PayloadProofView";
import { RedactionDiff } from "./RedactionDiff";
import { TelemetryBar } from "./TelemetryBar";
import type { AnalysisResult, RedactedEntity, TelemetryData } from "../types/privacy";

export type OutputTab = "analysis" | "shield" | "proof";

interface OutputWorkbenchProps {
  activeTab: OutputTab;
  onTabChange: (tab: OutputTab) => void;
  telemetry: TelemetryData | null;
  maskedCount: number;
  isRunningStage1: boolean;
  isRunningStage2: boolean;
  redactedText: string;
  entities: RedactedEntity[];
  redactionCounts: Record<string, number>;
  stage1Warning?: string;
  stage2Warning?: string;
  analysis: AnalysisResult | null;
  rehydrate: boolean;
  onToggleRehydrate: (next: boolean) => void;
  isSaving: boolean;
  savedId: string | null;
  canSaveToCloud: boolean;
  firebaseConfigured: boolean;
  onToggleEntity: (id: string) => void;
  onAnalyzeRedacted: () => void;
  onSaveAudit: () => void;
  onGuestAndSave: () => void;
}

export function OutputWorkbench({
  activeTab,
  onTabChange,
  telemetry,
  maskedCount,
  isRunningStage1,
  isRunningStage2,
  redactedText,
  entities,
  redactionCounts,
  stage1Warning,
  stage2Warning,
  analysis,
  rehydrate,
  onToggleRehydrate,
  isSaving,
  savedId,
  canSaveToCloud,
  firebaseConfigured,
  onToggleEntity,
  onAnalyzeRedacted,
  onSaveAudit,
  onGuestAndSave,
}: OutputWorkbenchProps) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <TelemetryBar
        telemetry={telemetry}
        maskedCount={maskedCount}
        isRunningStage1={isRunningStage1}
        isRunningStage2={isRunningStage2}
      />

      {/* Clear, Always-Visible Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => onTabChange("analysis")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            activeTab === "analysis"
              ? "bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/40"
              : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
          }`}
        >
          <FileSearch className="h-3.5 w-3.5" />
          <span>Risk Audit &amp; Rewrite</span>
          {analysis && (
            <span className="rounded bg-slate-950/80 px-1.5 py-0.5 text-[10px] text-sky-300">
              {analysis.riskScore}/100
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onTabChange("shield")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            activeTab === "shield"
              ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40"
              : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
          }`}
        >
          <Shield className="h-3.5 w-3.5" />
          <span>Privacy Shield Diff</span>
          {redactedText && (
            <span className="rounded bg-slate-950/80 px-1.5 py-0.5 text-[10px] text-emerald-300">
              {maskedCount} masked
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onTabChange("proof")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            activeTab === "proof"
              ? "bg-purple-500/20 text-purple-200 ring-1 ring-purple-500/40"
              : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Cloud Payload Proof</span>
        </button>
      </div>

      {activeTab === "analysis" && (
        <AnalysisPanel
          analysis={analysis}
          entities={entities}
          maskedCount={maskedCount}
          warning={stage2Warning}
          rehydrate={rehydrate}
          onToggleRehydrate={onToggleRehydrate}
          isSaving={isSaving}
          savedId={savedId}
          canSaveToCloud={canSaveToCloud}
          firebaseConfigured={firebaseConfigured}
          onSaveAudit={onSaveAudit}
          onGuestAndSave={onGuestAndSave}
          onJumpToShield={() => onTabChange("shield")}
        />
      )}

      {activeTab === "shield" && (
        <RedactionDiff
          redactedText={redactedText}
          entities={entities}
          redactionCounts={redactionCounts}
          aiWarning={stage1Warning}
          onToggleEntity={onToggleEntity}
          onAnalyzeRedacted={onAnalyzeRedacted}
          isAnalyzing={isRunningStage2}
        />
      )}

      {activeTab === "proof" && (
        <PayloadProofView
          redactedText={redactedText}
          entities={entities}
          stage1Engine={telemetry?.stage1Engine}
        />
      )}
    </section>
  );
}

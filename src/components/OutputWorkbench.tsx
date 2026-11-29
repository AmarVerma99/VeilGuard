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
    <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <TelemetryBar
        telemetry={telemetry}
        maskedCount={maskedCount}
        isRunningStage1={isRunningStage1}
        isRunningStage2={isRunningStage2}
      />

      {/* Clean Editorial Underline Tabs */}
      <div className="flex flex-wrap gap-4 border-b border-slate-200">
        <button
          type="button"
          onClick={() => onTabChange("analysis")}
          className={`inline-flex items-center gap-1.5 border-b-2 pb-2.5 text-xs font-semibold transition ${
            activeTab === "analysis"
              ? "border-teal-700 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <FileSearch className="h-3.5 w-3.5" />
          <span>Risk Audit &amp; Rewrite</span>
          {analysis && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
              {analysis.riskScore}/100
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onTabChange("shield")}
          className={`inline-flex items-center gap-1.5 border-b-2 pb-2.5 text-xs font-semibold transition ${
            activeTab === "shield"
              ? "border-teal-700 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Shield className="h-3.5 w-3.5" />
          <span>Privacy Shield Diff</span>
          {redactedText && (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
              {maskedCount} masked
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onTabChange("proof")}
          className={`inline-flex items-center gap-1.5 border-b-2 pb-2.5 text-xs font-semibold transition ${
            activeTab === "proof"
              ? "border-teal-700 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-800"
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

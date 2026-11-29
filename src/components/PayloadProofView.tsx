import { Cloud, Lock, ShieldCheck } from "lucide-react";
import type { RedactedEntity, Stage1Engine } from "../types/privacy";

interface PayloadProofViewProps {
  redactedText: string;
  entities: RedactedEntity[];
  stage1Engine: Stage1Engine | undefined;
}

export function PayloadProofView({
  redactedText,
  entities,
  stage1Engine,
}: PayloadProofViewProps) {
  const activeEntities = entities.filter((e) => e.enabled);
  const protectedLocally =
    stage1Engine === "on-device" || stage1Engine === "regex-only";

  if (!redactedText) {
    return (
      <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center">
        <ShieldCheck className="mb-2 h-8 w-8 text-slate-400" />
        <p className="text-xs text-slate-600">
          Run <strong>Mask Locally Only</strong> or{" "}
          <strong>Protect Locally &amp; Analyze</strong> to inspect the exact
          zero-leak payload sent to Google Cloud.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div
        className={`flex items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
          protectedLocally
            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
            : "border-amber-200 bg-amber-50 text-amber-900"
        }`}
      >
        <span className="font-medium">
          {protectedLocally
            ? "Verified: 0 bytes of raw PII left your browser during Stage 1."
            : "Stage 1 used Cloud Fallback on this browser (local regex still protected secrets first)."}
        </span>
        <span className="font-mono font-semibold">
          {activeEntities.length} masked
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {/* Left: Kept in browser RAM */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-teal-800">
            <Lock className="h-3.5 w-3.5" />
            <span>Stayed Strictly in Browser RAM</span>
          </div>
          {activeEntities.length === 0 ? (
            <p className="text-xs text-slate-500">
              No sensitive entities currently masked.
            </p>
          ) : (
            <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1 font-mono text-[11px]">
              {activeEntities.map((ent) => (
                <div
                  key={ent.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                >
                  <span className="font-semibold text-teal-700">
                    {ent.placeholder}
                  </span>
                  <span className="truncate text-slate-700" title={ent.originalValue}>
                    {ent.originalValue}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Exact payload sent to Cloud Gemini */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-blue-800">
            <Cloud className="h-3.5 w-3.5" />
            <span>Exact Payload Sent to Cloud Gemini</span>
          </div>
          <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-[11px] leading-relaxed text-slate-800">
            {redactedText}
          </pre>
        </div>
      </div>
    </div>
  );
}

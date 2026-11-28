import { useEffect, useState } from "react";
import { Eye, EyeOff, FileCode2, ShieldCheck, X } from "lucide-react";
import { segmentRedactedText } from "../services/privacy/rehydrate";
import type { RedactedEntity } from "../types/privacy";

interface RedactionDiffProps {
  redactedText: string;
  entities: RedactedEntity[];
  redactionCounts: Record<string, number>;
  aiWarning?: string;
  onToggleEntity: (id: string) => void;
  onAnalyzeRedacted: () => void;
  isAnalyzing: boolean;
}

const SOURCE_LABELS: Record<RedactedEntity["source"], string> = {
  regex: "Regex",
  "on-device-ai": "Nano",
  "cloud-ai": "Cloud",
  manual: "Manual",
};

export function RedactionDiff({
  redactedText,
  entities,
  redactionCounts,
  aiWarning,
  onToggleEntity,
  onAnalyzeRedacted,
  isAnalyzing,
}: RedactionDiffProps) {
  const [showPayloadModal, setShowPayloadModal] = useState(false);
  const [revealInTooltip, setRevealInTooltip] = useState(false);

  useEffect(() => {
    if (!showPayloadModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowPayloadModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showPayloadModal]);

  const segments = segmentRedactedText(redactedText, entities);

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">
            2. Local Redaction Shield Preview
          </h2>
          <p className="text-xs text-slate-400">
            Verify masked tokens before sending sanitized text to Cloud Gemini
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRevealInTooltip((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
          >
            {revealInTooltip ? (
              <EyeOff className="h-3.5 w-3.5" />
            ) : (
              <Eye className="h-3.5 w-3.5" />
            )}
            <span>{revealInTooltip ? "Hide Values" : "Inspect Values"}</span>
          </button>

          {redactedText && (
            <button
              type="button"
              onClick={() => setShowPayloadModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-500/20"
            >
              <FileCode2 className="h-3.5 w-3.5" />
              <span>Inspect Cloud Payload</span>
            </button>
          )}
        </div>
      </div>

      {aiWarning && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          {aiWarning}
        </div>
      )}

      {redactedText ? (
        <>
          {Object.keys(redactionCounts).length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(redactionCounts).map(([cat, count]) => (
                <span
                  key={cat}
                  className="rounded-md border border-slate-700/80 bg-slate-950 px-2 py-0.5 font-mono text-[11px] text-slate-300"
                >
                  {cat}: <strong className="text-emerald-400">{count}</strong>
                </span>
              ))}
            </div>
          )}

          <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-200">
            {segments.map((seg, idx) =>
              seg.entity ? (
                <button
                  key={`${seg.entity.id}_${idx}`}
                  type="button"
                  onClick={() => onToggleEntity(seg.entity!.id)}
                  title={`Click to toggle masking (original: ${seg.entity.originalValue})`}
                  className="mx-0.5 inline-flex items-center rounded bg-emerald-500/20 px-1.5 py-0.5 font-semibold text-emerald-300 ring-1 ring-emerald-500/40 transition hover:bg-emerald-500/30"
                >
                  {revealInTooltip ? seg.entity.originalValue : seg.text}
                </button>
              ) : (
                <span key={idx}>{seg.text}</span>
              ),
            )}
          </div>

          {entities.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>
                  Detected Entities ({entities.filter((e) => e.enabled).length}/
                  {entities.length} masked — click pill to toggle)
                </span>
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={onAnalyzeRedacted}
                  className="font-medium text-sky-300 hover:text-sky-200 disabled:opacity-50"
                >
                  {isAnalyzing ? "Analyzing..." : "Re-run Cloud Analysis →"}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {entities.map((ent) => (
                  <button
                    key={ent.id}
                    type="button"
                    onClick={() => onToggleEntity(ent.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] transition ${
                      ent.enabled
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                        : "border-slate-700 bg-slate-900 text-slate-500 line-through"
                    }`}
                  >
                    <span className="font-mono font-semibold">{ent.placeholder}</span>
                    {revealInTooltip && (
                      <span className="max-w-[140px] truncate text-slate-300">
                        ({ent.originalValue})
                      </span>
                    )}
                    <span className="rounded bg-slate-950/70 px-1 py-0.5 text-[10px] text-slate-400">
                      {SOURCE_LABELS[ent.source]}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="flex min-h-[140px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-950/50 p-6 text-center">
          <ShieldCheck className="mb-2 h-7 w-7 text-slate-600" />
          <p className="text-xs text-slate-400">
            Run <strong>Shield Only</strong> or <strong>Shield &amp; Analyze</strong> to inspect locally masked tokens.
          </p>
        </div>
      )}

      {showPayloadModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cloud Payload Proof Inspector"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Cloud Payload Proof Inspector
                </h3>
                <p className="text-xs text-slate-400">
                  Exact sanitized prompt body transmitted to Firebase AI Logic Stage 2
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPayloadModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              <pre className="whitespace-pre-wrap rounded-xl border border-emerald-500/30 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-emerald-200">
                {redactedText}
              </pre>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

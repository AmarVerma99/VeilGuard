import { useEffect } from "react";
import { History, Trash2, X } from "lucide-react";
import type { SanitizedAuditRecord } from "../types/privacy";

interface HistoryDrawerProps {
  open: boolean;
  audits: SanitizedAuditRecord[];
  loading: boolean;
  isAuthenticated: boolean;
  onClose: () => void;
  onSelectAudit: (audit: SanitizedAuditRecord) => void;
  onDeleteAudit: (auditId: string) => void;
}

export function HistoryDrawer({
  open,
  audits,
  loading,
  isAuthenticated,
  onClose,
  onSelectAudit,
  onDeleteAudit,
}: HistoryDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sanitized Audit History"
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-teal-700" />
            <h3 className="text-sm font-semibold text-slate-900">
              Sanitized Audit History (Firestore)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {!isAuthenticated ? (
            <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
              Sign in with Google or click <strong>Guest Mode</strong> in the header to persist and browse your sanitized audit reports in Cloud Firestore. Zero raw PII is ever stored.
            </p>
          ) : loading ? (
            <p className="text-xs text-slate-500">Loading sanitized audits...</p>
          ) : audits.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
              No saved audits yet. Run <strong>Protect Locally &amp; Analyze</strong> and click <strong>Save Audit</strong>.
            </p>
          ) : (
            <div className="space-y-2.5">
              {audits.map((audit) => (
                <div
                  key={audit.id}
                  className="rounded-xl border border-slate-200 bg-white p-3 transition hover:border-slate-300 hover:bg-slate-50/70"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectAudit(audit);
                        onClose();
                      }}
                      className="text-left"
                    >
                      <div className="text-xs font-semibold text-slate-900 hover:text-teal-700">
                        {audit.title}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="uppercase">{audit.category}</span>
                        <span>·</span>
                        <span>Risk {audit.analysis.riskScore}/100</span>
                        <span>·</span>
                        <span>
                          {new Date(audit.createdAtMs).toLocaleDateString()}
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAudit(audit.id)}
                      title="Delete Audit"
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

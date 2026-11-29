import { useEffect } from "react";
import { Cpu, Database, ShieldCheck, Sliders, X } from "lucide-react";
import type { LocalDeviceCapability } from "../services/ai/hybridClient";
import type { RemoteAppConfig } from "../types/privacy";

interface SystemConfigModalProps {
  open: boolean;
  onClose: () => void;
  projectInfo: {
    configured: boolean;
    projectId: string;
    appCheckStatus: string;
  };
  remoteConfig: RemoteAppConfig;
  capability: LocalDeviceCapability;
}

export function SystemConfigModal({
  open,
  onClose,
  projectInfo,
  remoteConfig,
  capability,
}: SystemConfigModalProps) {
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
      aria-label="Firebase and Hybrid AI System Diagnostics"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-teal-700" />
            <h3 className="text-sm font-semibold text-slate-900">
              Firebase &amp; Hybrid AI System Diagnostics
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

        <div className="space-y-3.5 p-5 text-xs">
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center gap-2 font-semibold text-slate-900">
              <Database className="h-4 w-4 text-blue-600" />
              <span>Firebase Project &amp; App Check</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-slate-700">
              <span className="text-slate-500">Project ID:</span>
              <span className="font-mono font-medium">{projectInfo.projectId}</span>
              <span className="text-slate-500">SDK Configured:</span>
              <span>{projectInfo.configured ? "Yes" : "Pending (.env.local)"}</span>
              <span className="text-slate-500">App Check Status:</span>
              <span className="font-mono font-medium text-teal-700">
                {projectInfo.appCheckStatus}
              </span>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center gap-2 font-semibold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-teal-700" />
              <span>
                Remote Config ({remoteConfig.source === "remote" ? "Live" : "In-App Defaults"})
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-slate-700">
              <span className="text-slate-500">cloud_model_name:</span>
              <span className="font-mono">{remoteConfig.cloudModelName}</span>
              <span className="text-slate-500">prefer_on_device_redaction:</span>
              <span className="font-mono">
                {String(remoteConfig.preferOnDeviceRedaction)}
              </span>
              <span className="text-slate-500">max_on_device_chars:</span>
              <span className="font-mono">{remoteConfig.maxOnDeviceChars}</span>
              <span className="text-slate-500">default_analysis_focus:</span>
              <span className="font-mono">{remoteConfig.defaultAnalysisFocus}</span>
            </div>
          </div>

          <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center gap-2 font-semibold text-slate-900">
              <Cpu className="h-4 w-4 text-slate-700" />
              <span>On-Device Model Capability (Chrome Prompt API)</span>
            </div>
            <p className="text-slate-700">
              Status: <strong className="font-mono">{capability.status}</strong> —{" "}
              {capability.detail}
            </p>
            <p className="text-slate-500">
              To enable local Gemma 4 / Gemini Nano in Chrome Desktop, open{" "}
              <code className="rounded bg-white px-1 py-0.5 text-slate-800 ring-1 ring-slate-200">
                chrome://flags
              </code>{" "}
              and enable{" "}
              <code className="rounded bg-white px-1 py-0.5 text-slate-800 ring-1 ring-slate-200">
                #prompt-api
              </code>{" "}
              and{" "}
              <code className="rounded bg-white px-1 py-0.5 text-slate-800 ring-1 ring-slate-200">
                #gemma4-for-built-in-ai
              </code>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

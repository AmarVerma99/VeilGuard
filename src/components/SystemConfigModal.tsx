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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-white">
              Firebase &amp; Hybrid AI System Diagnostics
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5 text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-white">
              <Database className="h-4 w-4 text-sky-400" />
              <span>Firebase Project &amp; App Check</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-slate-300">
              <span className="text-slate-400">Project ID:</span>
              <span className="font-mono">{projectInfo.projectId}</span>
              <span className="text-slate-400">SDK Configured:</span>
              <span>{projectInfo.configured ? "Yes" : "Pending (.env.local)"}</span>
              <span className="text-slate-400">App Check Status:</span>
              <span className="font-mono text-emerald-300">
                {projectInfo.appCheckStatus}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>
                Remote Config ({remoteConfig.source === "remote" ? "Live" : "In-App Defaults"})
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-slate-300">
              <span className="text-slate-400">cloud_model_name:</span>
              <span className="font-mono">{remoteConfig.cloudModelName}</span>
              <span className="text-slate-400">prefer_on_device_redaction:</span>
              <span className="font-mono">
                {String(remoteConfig.preferOnDeviceRedaction)}
              </span>
              <span className="text-slate-400">max_on_device_chars:</span>
              <span className="font-mono">{remoteConfig.maxOnDeviceChars}</span>
              <span className="text-slate-400">default_analysis_focus:</span>
              <span className="font-mono">{remoteConfig.defaultAnalysisFocus}</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-white">
              <Cpu className="h-4 w-4 text-purple-400" />
              <span>On-Device Model Capability (Chrome Prompt API)</span>
            </div>
            <p className="text-slate-300">
              Status: <strong className="font-mono">{capability.status}</strong> —{" "}
              {capability.detail}
            </p>
            <p className="text-slate-400">
              To test on-device Gemini Nano locally in Chrome Desktop, enable{" "}
              <code className="text-slate-200">
                chrome://flags/#prompt-api-for-gemini-nano
              </code>{" "}
              and{" "}
              <code className="text-slate-200">
                chrome://flags/#optimization-guide-on-device-model
              </code>
              . On other browsers, VeilGuard automatically uses Cloud Fallback.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

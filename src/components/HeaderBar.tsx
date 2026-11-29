import {
  Cpu,
  History,
  LogIn,
  LogOut,
  RefreshCw,
  Settings2,
  ShieldCheck,
  UserCheck,
  Wifi,
  WifiOff,
} from "lucide-react";
import type { User } from "firebase/auth";
import type { LocalDeviceCapability } from "../services/ai/hybridClient";
import type { HybridModePreference } from "../types/privacy";

interface HeaderBarProps {
  user: User | null;
  online: boolean;
  simulateOffline: boolean;
  onToggleSimulateOffline: () => void;
  capability: LocalDeviceCapability;
  nanoDownloadPct: number | null;
  modePreference: HybridModePreference;
  onModeChange: (mode: HybridModePreference) => void;
  onWarmupNano: () => void;
  onRefreshCapability: () => void;
  onSignInGoogle: () => void;
  onSignInGuest: () => void;
  onSignOut: () => void;
  onOpenHistory: () => void;
  onOpenConfig: () => void;
  firebaseConfigured: boolean;
}

export function HeaderBar({
  user,
  online,
  simulateOffline,
  onToggleSimulateOffline,
  capability,
  nanoDownloadPct,
  modePreference,
  onModeChange,
  onWarmupNano,
  onRefreshCapability,
  onSignInGoogle,
  onSignInGuest,
  onSignOut,
  onOpenHistory,
  onOpenConfig,
  firebaseConfigured,
}: HeaderBarProps) {
  const effectiveOnline = online && !simulateOffline;

  const capBadgeClasses =
    capability.status === "available"
      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
      : capability.status === "downloadable" || capability.status === "downloading"
        ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
        : "border-slate-700 bg-slate-800/80 text-slate-300";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 ring-1 ring-emerald-500/40">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-white">
                VeilGuard
              </h1>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                Hybrid AI
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Mask PII On-Device · Analyze Safely in Cloud
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* On-device Gemini Nano status + refresh */}
          <div
            title={capability.detail}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${capBadgeClasses}`}
          >
            <Cpu className="h-3.5 w-3.5" />
            <span>
              {nanoDownloadPct !== null
                ? `Downloading Nano ${nanoDownloadPct}%`
                : capability.status === "available"
                  ? "Nano Ready"
                  : capability.status === "downloadable"
                    ? "Nano Downloadable"
                    : capability.status === "downloading"
                      ? "Nano Downloading"
                      : "Cloud Fallback"}
            </span>
            <button
              type="button"
              onClick={onRefreshCapability}
              title="Re-check on-device Gemini Nano status"
              className="ml-0.5 rounded p-0.5 opacity-75 transition hover:bg-white/10 hover:opacity-100"
            >
              <RefreshCw className="h-3 w-3" />
            </button>
          </div>

          {firebaseConfigured &&
            (capability.status === "downloadable" ||
              capability.status === "downloading") &&
            nanoDownloadPct === null && (
              <button
                type="button"
                onClick={onWarmupNano}
                title="Trigger or check Chrome Gemini Nano model download"
                className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/25"
              >
                {capability.status === "downloading" ? "Check Download" : "Download Nano"}
              </button>
            )}

          {/* Online / Simulate Offline toggle */}
          <button
            type="button"
            onClick={onToggleSimulateOffline}
            title={
              simulateOffline
                ? "Simulated Offline Mode active — click to go back Online"
                : "Click to simulate Offline Mode and test local-only behavior"
            }
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              effectiveOnline
                ? "border-sky-500/30 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20"
                : "border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25"
            }`}
          >
            {effectiveOnline ? (
              <Wifi className="h-3.5 w-3.5" />
            ) : (
              <WifiOff className="h-3.5 w-3.5" />
            )}
            <span>
              {!online
                ? "Offline (Network)"
                : simulateOffline
                  ? "Simulated Offline"
                  : "Online"}
            </span>
          </button>

          <label className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1 text-xs text-slate-300">
            <span className="text-slate-400">Engine:</span>
            <select
              aria-label="Hybrid Inference Mode"
              value={modePreference}
              onChange={(e) => onModeChange(e.target.value as HybridModePreference)}
              className="bg-transparent font-medium text-slate-100 focus:outline-none"
            >
              <option value="auto" className="bg-slate-900">
                Auto Hybrid (Local → Cloud)
              </option>
              <option value="prefer-on-device" className="bg-slate-900">
                Prefer Local AI (Both)
              </option>
              <option value="only-on-device" className="bg-slate-900">
                Strict On-Device Only
              </option>
              <option value="only-cloud" className="bg-slate-900">
                Cloud Fallback Demo
              </option>
            </select>
          </label>

          <button
            type="button"
            onClick={onOpenConfig}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">System</span>
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
          >
            <History className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Audits</span>
          </button>

          {firebaseConfigured && (
            <>
              {user ? (
                <div className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1 text-xs">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="max-w-[120px] truncate text-slate-200">
                    {user.isAnonymous ? "Guest Judge" : user.displayName || user.email}
                  </span>
                  <button
                    type="button"
                    onClick={onSignOut}
                    title="Sign Out"
                    className="text-slate-400 transition hover:text-rose-300"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onSignInGuest}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
                  >
                    Guest Mode
                  </button>
                  <button
                    type="button"
                    onClick={onSignInGoogle}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-500"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>Sign In</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}

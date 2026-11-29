import {
  History,
  LogIn,
  LogOut,
  RefreshCw,
  Settings,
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

  const dotColor =
    capability.status === "available"
      ? "bg-emerald-500"
      : capability.status === "downloadable" || capability.status === "downloading"
        ? "bg-amber-500"
        : "bg-slate-400";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-700 text-white shadow-xs">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <h1 className="text-[15px] font-semibold tracking-tight text-slate-900">
                VeilGuard
              </h1>
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                Hybrid AI
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Mask PII on your device before cloud analysis
            </p>
          </div>
        </div>

        {/* Clean Utility Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Device AI status */}
          <div
            title={capability.detail}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
          >
            <span className={`h-2 w-2 rounded-full ${dotColor}`} />
            <span>
              {nanoDownloadPct !== null
                ? `Downloading ${nanoDownloadPct}%`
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
              title="Re-check local Gemini Nano status"
              className="rounded p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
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
                className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 transition hover:bg-amber-100"
              >
                {capability.status === "downloading" ? "Check Download" : "Download Nano"}
              </button>
            )}

          {/* Online / Simulate Offline */}
          <button
            type="button"
            onClick={onToggleSimulateOffline}
            title={
              simulateOffline
                ? "Simulated Offline active — click to return Online"
                : "Click to simulate Offline Mode"
            }
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              effectiveOnline
                ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                : "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100"
            }`}
          >
            {effectiveOnline ? (
              <Wifi className="h-3.5 w-3.5 text-teal-600" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-rose-600" />
            )}
            <span>
              {!online
                ? "Offline"
                : simulateOffline
                  ? "Simulated Offline"
                  : "Online"}
            </span>
          </button>

          {/* Engine Mode */}
          <select
            aria-label="Hybrid Inference Mode"
            value={modePreference}
            onChange={(e) => onModeChange(e.target.value as HybridModePreference)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-300 focus:border-teal-600 focus:outline-none"
          >
            <option value="auto">Auto Hybrid (Local → Cloud)</option>
            <option value="prefer-on-device">Prefer Local AI (Both)</option>
            <option value="only-on-device">Strict On-Device Only</option>
            <option value="only-cloud">Cloud Fallback Demo</option>
          </select>

          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <History className="h-3.5 w-3.5 text-slate-500" />
            <span>Audits</span>
          </button>

          <button
            type="button"
            onClick={onOpenConfig}
            title="System & Firebase Diagnostics"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <Settings className="h-3.5 w-3.5 text-slate-500" />
            <span className="hidden sm:inline">System</span>
          </button>

          {firebaseConfigured && (
            <>
              {user ? (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs">
                  <UserCheck className="h-3.5 w-3.5 text-teal-700" />
                  <span className="max-w-[115px] truncate font-medium text-slate-800">
                    {user.isAnonymous ? "Guest Judge" : user.displayName || user.email}
                  </span>
                  <button
                    type="button"
                    onClick={onSignOut}
                    title="Sign Out"
                    className="rounded p-0.5 text-slate-400 transition hover:bg-slate-200 hover:text-rose-600"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onSignInGuest}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    Guest Mode
                  </button>
                  <button
                    type="button"
                    onClick={onSignInGoogle}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800"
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

import { useCallback, useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { Info } from "lucide-react";
import { HeaderBar } from "./components/HeaderBar";
import { HistoryDrawer } from "./components/HistoryDrawer";
import { InputPanel } from "./components/InputPanel";
import { OutputWorkbench, type OutputTab } from "./components/OutputWorkbench";
import { PipelineStepper } from "./components/PipelineStepper";
import { SystemConfigModal } from "./components/SystemConfigModal";
import { SAMPLE_DOCUMENTS } from "./data/sampleDocs";
import {
  checkOnDeviceCapability,
  warmupOnDeviceModel,
  type LocalDeviceCapability,
} from "./services/ai/hybridClient";
import { runStage1Redaction } from "./services/ai/redactorAgent";
import { runStage2Analysis } from "./services/ai/analyzerAgent";
import {
  auth,
  DEFAULT_REMOTE_CONFIG,
  getFirebaseProjectInfo,
  isFirebaseConfigured,
  loadRemoteAppConfig,
  signInAsGuest,
  signInWithGoogle,
  signOutUser,
} from "./services/firebase";
import { applyRedactions } from "./services/privacy/regexGuard";
import {
  deleteSanitizedAudit,
  listSanitizedAudits,
  saveSanitizedAudit,
} from "./services/storage/auditRepo";
import type {
  AnalysisResult,
  DocumentCategory,
  HybridModePreference,
  RedactedEntity,
  RemoteAppConfig,
  SanitizedAuditRecord,
  TelemetryData,
} from "./types/privacy";

export function App() {
  const defaultSample = SAMPLE_DOCUMENTS[0];

  const [user, setUser] = useState<User | null>(null);
  const [online, setOnline] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [simulateOffline, setSimulateOffline] = useState(false);

  const [capability, setCapability] = useState<LocalDeviceCapability>({
    status: "unavailable",
    detail: "Checking on-device Gemini Nano availability...",
  });
  const [remoteConfig, setRemoteConfig] = useState<RemoteAppConfig>(
    DEFAULT_REMOTE_CONFIG,
  );
  const [modePreference, setModePreference] =
    useState<HybridModePreference>("auto");

  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(
    defaultSample.id,
  );
  const [title, setTitle] = useState(defaultSample.title);
  const [category, setCategory] = useState<DocumentCategory>(
    defaultSample.category,
  );
  const [rawText, setRawText] = useState(defaultSample.content);
  const [customTerms, setCustomTerms] = useState<string[]>([]);
  const [newCustomTerm, setNewCustomTerm] = useState("");
  const [focus, setFocus] = useState<"audit" | "summary" | "rewrite">("audit");

  const [activeTab, setActiveTab] = useState<OutputTab>("analysis");
  const [rehydrate, setRehydrate] = useState(false);

  const [entities, setEntities] = useState<RedactedEntity[]>([]);
  const [redactedText, setRedactedText] = useState("");
  const [redactionCounts, setRedactionCounts] = useState<Record<string, number>>(
    {},
  );
  const [stage1Warning, setStage1Warning] = useState<string | undefined>();

  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [stage2Warning, setStage2Warning] = useState<string | undefined>();
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null);

  const [isRunningStage1, setIsRunningStage1] = useState(false);
  const [isRunningStage2, setIsRunningStage2] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [audits, setAudits] = useState<SanitizedAuditRecord[]>([]);
  const [loadingAudits, setLoadingAudits] = useState(false);
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [nanoDownloadPct, setNanoDownloadPct] = useState<number | null>(null);

  const projectInfo = getFirebaseProjectInfo();
  const effectiveOnline = online && !simulateOffline;
  const effectiveMode: HybridModePreference = simulateOffline
    ? "only-on-device"
    : modePreference;

  const refreshCapability = useCallback(async () => {
    const cap = await checkOnDeviceCapability();
    setCapability(cap);
  }, []);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    void refreshCapability();
    void loadRemoteAppConfig().then((cfg) => {
      setRemoteConfig(cfg);
      setFocus(cfg.defaultAnalysisFocus);
      if (!cfg.preferOnDeviceRedaction) {
        setModePreference("only-cloud");
      }
    });

    const unsub = auth
      ? onAuthStateChanged(auth, (nextUser) => {
          setUser(nextUser);
        })
      : undefined;

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      unsub?.();
    };
  }, [refreshCapability]);

  // Poll Chrome Prompt API while downloading so badge flips to "Nano Ready" automatically
  useEffect(() => {
    if (capability.status !== "downloading") return;
    const timer = window.setInterval(() => {
      void refreshCapability();
    }, 8000);
    return () => window.clearInterval(timer);
  }, [capability.status, refreshCapability]);

  const refreshAudits = useCallback(async (uid: string) => {
    setLoadingAudits(true);
    try {
      const items = await listSanitizedAudits(uid);
      setAudits(items);
    } finally {
      setLoadingAudits(false);
    }
  }, []);

  useEffect(() => {
    if (historyOpen && user) {
      void refreshAudits(user.uid);
    }
  }, [historyOpen, user, refreshAudits]);

  const resetOutputs = () => {
    setEntities([]);
    setRedactedText("");
    setRedactionCounts({});
    setAnalysis(null);
    setTelemetry(null);
    setStage1Warning(undefined);
    setStage2Warning(undefined);
    setSavedId(null);
    setRehydrate(false);
  };

  const handleSelectSample = (sampleId: string) => {
    const found = SAMPLE_DOCUMENTS.find((s) => s.id === sampleId);
    if (!found) return;
    setSelectedSampleId(found.id);
    setTitle(found.title);
    setCategory(found.category);
    setRawText(found.content);
    resetOutputs();
  };

  const handleRawTextChange = (nextText: string) => {
    setRawText(nextText);
    setSelectedSampleId(null);
    setSavedId(null);
  };

  const handleClearAll = () => {
    setSelectedSampleId(null);
    setTitle("");
    setCategory("custom");
    setRawText("");
    setCustomTerms([]);
    setNewCustomTerm("");
    resetOutputs();
  };

  const handleAddCustomTerm = () => {
    const trimmed = newCustomTerm.trim();
    if (!trimmed) return;
    if (!customTerms.includes(trimmed)) {
      setCustomTerms((prev) => [...prev, trimmed]);
    }
    setNewCustomTerm("");
  };

  const handleToggleEntity = (entityId: string) => {
    const updated = entities.map((ent) =>
      ent.id === entityId ? { ...ent, enabled: !ent.enabled } : ent,
    );
    setEntities(updated);
    const { redactedText: nextText, counts } = applyRedactions(rawText, updated);
    setRedactedText(nextText);
    setRedactionCounts(counts);
  };

  const executeStage1 = async () => {
    setIsRunningStage1(true);
    setStage1Warning(undefined);
    setSavedId(null);
    try {
      const res = await runStage1Redaction({
        rawText,
        customTerms,
        modePreference: effectiveMode,
        cloudModelName: remoteConfig.cloudModelName,
        maxOnDeviceChars: remoteConfig.maxOnDeviceChars,
      });
      setEntities(res.entities);
      setRedactedText(res.redactedText);
      setRedactionCounts(res.counts);
      setStage1Warning(res.aiWarning);
      setTelemetry({
        stage1Engine: res.stage1Engine,
        stage1LatencyMs: res.stage1LatencyMs,
        stage2Engine: "offline-unavailable",
        stage2LatencyMs: 0,
        online: effectiveOnline,
      });
      return res;
    } finally {
      setIsRunningStage1(false);
    }
  };

  const executeStage2 = async (
    sanitizedInput: string,
    stage1Telemetry?: { engine: TelemetryData["stage1Engine"]; latencyMs: number },
  ) => {
    setIsRunningStage2(true);
    setStage2Warning(undefined);
    setSavedId(null);
    try {
      const res = await runStage2Analysis({
        redactedText: sanitizedInput,
        category,
        focus,
        modePreference: effectiveMode,
        cloudModelName: remoteConfig.cloudModelName,
      });
      setAnalysis(res.analysis);
      setStage2Warning(res.warning);
      setTelemetry((prev) => ({
        stage1Engine:
          stage1Telemetry?.engine ?? prev?.stage1Engine ?? "regex-only",
        stage1LatencyMs:
          stage1Telemetry?.latencyMs ?? prev?.stage1LatencyMs ?? 0,
        stage2Engine: res.stage2Engine,
        stage2LatencyMs: res.stage2LatencyMs,
        online: effectiveOnline,
      }));
    } finally {
      setIsRunningStage2(false);
    }
  };

  const handleRunShieldOnly = async () => {
    setAnalysis(null);
    setStage2Warning(undefined);
    setActiveTab("shield");
    await executeStage1();
  };

  const handleRunFullPipeline = async () => {
    setActiveTab("analysis");
    const s1 = await executeStage1();
    await executeStage2(s1.redactedText, {
      engine: s1.stage1Engine,
      latencyMs: s1.stage1LatencyMs,
    });
  };

  const handleAnalyzeRedacted = async () => {
    if (!redactedText) return;
    setActiveTab("analysis");
    await executeStage2(redactedText);
  };

  const handleSaveAudit = async (overrideUser?: User | null) => {
    const activeUser = overrideUser ?? user;
    if (!activeUser || !analysis || !telemetry || !redactedText) return;
    setIsSaving(true);
    setAuthError(null);
    try {
      const id = await saveSanitizedAudit({
        userId: activeUser.uid,
        title: title || "Sanitized Audit",
        category,
        redactedText,
        redactionCounts,
        analysis,
        telemetry,
      });
      setSavedId(id);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Failed to save audit to Firestore.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleGuestAndSave = async () => {
    setAuthError(null);
    try {
      const guestUser = await signInAsGuest();
      if (guestUser) {
        await handleSaveAudit(guestUser);
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Guest authentication failed.",
      );
    }
  };

  const handleSignInGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Google sign-in failed.");
    }
  };

  const handleSignInGuest = async () => {
    setAuthError(null);
    try {
      await signInAsGuest();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Guest authentication failed.",
      );
    }
  };

  const handleLoadSavedAudit = (audit: SanitizedAuditRecord) => {
    setSelectedSampleId(null);
    setTitle(audit.title);
    setCategory(audit.category);
    setRawText(audit.redactedText);
    setEntities([]);
    setRedactedText(audit.redactedText);
    setRedactionCounts(audit.redactionCounts);
    setAnalysis(audit.analysis);
    setTelemetry(audit.telemetry);
    setSavedId(audit.id);
    setRehydrate(false);
    setActiveTab("analysis");
  };

  const handleDeleteAudit = async (auditId: string) => {
    if (!user) return;
    await deleteSanitizedAudit(user.uid, auditId);
    setAudits((prev) => prev.filter((a) => a.id !== auditId));
  };

  const handleWarmupNano = async () => {
    setAuthError(null);
    setNanoDownloadPct(0);
    try {
      await warmupOnDeviceModel(remoteConfig.cloudModelName, (pct) => {
        setNanoDownloadPct(pct);
      });
      await refreshCapability();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : "Unable to initialize on-device Gemini Nano model.",
      );
    } finally {
      setNanoDownloadPct(null);
    }
  };

  const maskedCount = entities.filter((e) => e.enabled).length;
  const isBusy = isRunningStage1 || isRunningStage2;

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900">
      <HeaderBar
        user={user}
        online={online}
        simulateOffline={simulateOffline}
        onToggleSimulateOffline={() => setSimulateOffline((v) => !v)}
        capability={capability}
        nanoDownloadPct={nanoDownloadPct}
        modePreference={modePreference}
        onModeChange={setModePreference}
        onWarmupNano={() => void handleWarmupNano()}
        onRefreshCapability={() => void refreshCapability()}
        onSignInGoogle={() => void handleSignInGoogle()}
        onSignInGuest={() => void handleSignInGuest()}
        onSignOut={() => void signOutUser()}
        onOpenHistory={() => setHistoryOpen(true)}
        onOpenConfig={() => setConfigModalOpen(true)}
        firebaseConfigured={isFirebaseConfigured}
      />

      <main className="mx-auto max-w-7xl space-y-4 px-4 py-5 sm:px-6">
        {!isFirebaseConfigured && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <strong>Firebase Setup Pending:</strong> Copy{" "}
              <code className="rounded bg-white px-1 py-0.5 ring-1 ring-amber-200">.env.example</code>{" "}
              to <code className="rounded bg-white px-1 py-0.5 ring-1 ring-amber-200">.env.local</code>{" "}
              with your Firebase Web App config and App Check settings to activate
              Firebase AI Logic, Auth, Remote Config, and Firestore. The local
              regex privacy shield already runs offline right now.
            </div>
          </div>
        )}

        {authError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800">
            {authError}
          </div>
        )}

        <PipelineStepper
          hasRedaction={Boolean(redactedText)}
          maskedCount={maskedCount}
          isRunningStage1={isRunningStage1}
          isRunningStage2={isRunningStage2}
          analysis={analysis}
          telemetry={telemetry}
          rehydrated={rehydrate}
        />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <InputPanel
              title={title}
              category={category}
              rawText={rawText}
              selectedSampleId={selectedSampleId}
              customTerms={customTerms}
              newCustomTerm={newCustomTerm}
              focus={focus}
              maxOnDeviceChars={remoteConfig.maxOnDeviceChars}
              isBusy={isBusy}
              onTitleChange={setTitle}
              onCategoryChange={setCategory}
              onRawTextChange={handleRawTextChange}
              onClearAll={handleClearAll}
              onNewCustomTermChange={setNewCustomTerm}
              onAddCustomTerm={handleAddCustomTerm}
              onRemoveCustomTerm={(term) =>
                setCustomTerms((prev) => prev.filter((t) => t !== term))
              }
              onFocusChange={setFocus}
              onSelectSample={handleSelectSample}
              onRunShieldOnly={() => void handleRunShieldOnly()}
              onRunFullPipeline={() => void handleRunFullPipeline()}
            />
          </div>

          <div className="lg:col-span-7">
            <OutputWorkbench
              activeTab={activeTab}
              onTabChange={setActiveTab}
              telemetry={telemetry}
              maskedCount={maskedCount}
              isRunningStage1={isRunningStage1}
              isRunningStage2={isRunningStage2}
              redactedText={redactedText}
              entities={entities}
              redactionCounts={redactionCounts}
              stage1Warning={stage1Warning}
              stage2Warning={stage2Warning}
              analysis={analysis}
              rehydrate={rehydrate}
              onToggleRehydrate={setRehydrate}
              isSaving={isSaving}
              savedId={savedId}
              canSaveToCloud={Boolean(user && isFirebaseConfigured)}
              firebaseConfigured={isFirebaseConfigured}
              onToggleEntity={handleToggleEntity}
              onAnalyzeRedacted={() => void handleAnalyzeRedacted()}
              onSaveAudit={() => void handleSaveAudit()}
              onGuestAndSave={() => void handleGuestAndSave()}
            />
          </div>
        </div>
      </main>

      <HistoryDrawer
        open={historyOpen}
        audits={audits}
        loading={loadingAudits}
        isAuthenticated={Boolean(user)}
        onClose={() => setHistoryOpen(false)}
        onSelectAudit={handleLoadSavedAudit}
        onDeleteAudit={(id) => void handleDeleteAudit(id)}
      />

      <SystemConfigModal
        open={configModalOpen}
        onClose={() => setConfigModalOpen(false)}
        projectInfo={projectInfo}
        remoteConfig={remoteConfig}
        capability={capability}
      />
    </div>
  );
}

export default App;

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  type Timestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import type {
  AnalysisResult,
  DocumentCategory,
  SanitizedAuditRecord,
  TelemetryData,
} from "../../types/privacy";

export interface SaveAuditPayload {
  userId: string;
  title: string;
  category: DocumentCategory;
  redactedText: string;
  redactionCounts: Record<string, number>;
  analysis: AnalysisResult;
  telemetry: TelemetryData;
}

/**
 * Persists strictly sanitized audit data (never raw PII or placeholder maps)
 * under /users/{userId}/audits/{auditId}, matching firestore.rules schema.
 */
export async function saveSanitizedAudit(
  payload: SaveAuditPayload,
): Promise<string> {
  if (!db) {
    throw new Error("Cloud Firestore is not configured.");
  }

  const auditsRef = collection(db, "users", payload.userId, "audits");
  const safeTitle = payload.title.trim().slice(0, 200) || "Untitled Audit";
  const safeRedacted = payload.redactedText.slice(0, 50000);

  const docRef = await addDoc(auditsRef, {
    userId: payload.userId,
    title: safeTitle,
    category: payload.category,
    redactedText: safeRedacted,
    redactionCounts: payload.redactionCounts,
    analysis: {
      riskLevel: payload.analysis.riskLevel,
      riskScore: Math.max(0, Math.min(100, Math.round(payload.analysis.riskScore))),
      executiveSummary: payload.analysis.executiveSummary.slice(0, 5000),
      findings: payload.analysis.findings.slice(0, 25),
      actionItems: payload.analysis.actionItems.slice(0, 25),
      safeRewrite: payload.analysis.safeRewrite.slice(0, 50000),
    },
    telemetry: {
      stage1Engine: payload.telemetry.stage1Engine,
      stage1LatencyMs: Math.max(0, Math.round(payload.telemetry.stage1LatencyMs)),
      stage2Engine: payload.telemetry.stage2Engine,
      stage2LatencyMs: Math.max(0, Math.round(payload.telemetry.stage2LatencyMs)),
      online: Boolean(payload.telemetry.online),
    },
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function listSanitizedAudits(
  userId: string,
): Promise<SanitizedAuditRecord[]> {
  if (!db) return [];

  const auditsRef = collection(db, "users", userId, "audits");
  const q = query(auditsRef, orderBy("createdAt", "desc"), limit(20));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((snap) => {
    const data = snap.data();
    const ts = data.createdAt as Timestamp | undefined;
    return {
      id: snap.id,
      userId: String(data.userId ?? userId),
      title: String(data.title ?? "Untitled Audit"),
      category: (data.category as DocumentCategory) ?? "custom",
      redactedText: String(data.redactedText ?? ""),
      redactionCounts: (data.redactionCounts as Record<string, number>) ?? {},
      analysis: data.analysis as AnalysisResult,
      telemetry: data.telemetry as TelemetryData,
      createdAtMs: ts ? ts.toMillis() : Date.now(),
    };
  });
}

export async function deleteSanitizedAudit(
  userId: string,
  auditId: string,
): Promise<void> {
  if (!db) return;
  await deleteDoc(doc(db, "users", userId, "audits", auditId));
}

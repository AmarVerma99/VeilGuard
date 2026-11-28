export type DocumentCategory =
  | "healthcare"
  | "legal"
  | "support"
  | "hr"
  | "custom";

export type EntityType =
  | "PERSON"
  | "EMAIL"
  | "PHONE"
  | "SSN"
  | "CREDIT_CARD"
  | "API_KEY"
  | "IP_ADDRESS"
  | "ORG"
  | "LOCATION"
  | "DATE_DOB"
  | "MEDICAL_ID"
  | "CUSTOM";

export type RedactionSource = "regex" | "on-device-ai" | "cloud-ai" | "manual";

export interface RedactedEntity {
  id: string;
  placeholder: string;
  originalValue: string;
  type: EntityType;
  source: RedactionSource;
  enabled: boolean;
}

export type HybridModePreference =
  | "auto"
  | "prefer-on-device"
  | "only-on-device"
  | "only-cloud";

export type Stage1Engine = "on-device" | "cloud" | "regex-only";
export type Stage2Engine = "cloud" | "on-device" | "offline-unavailable";

export interface TelemetryData {
  stage1Engine: Stage1Engine;
  stage1LatencyMs: number;
  stage2Engine: Stage2Engine;
  stage2LatencyMs: number;
  online: boolean;
}

export type RiskLevel = "low" | "medium" | "high" | "critical";

export interface AuditFinding {
  severity: "low" | "medium" | "high";
  title: string;
  detail: string;
}

export interface AnalysisResult {
  riskLevel: RiskLevel;
  riskScore: number;
  executiveSummary: string;
  findings: AuditFinding[];
  actionItems: string[];
  safeRewrite: string;
}

export interface RedactionResult {
  redactedText: string;
  entities: RedactedEntity[];
  counts: Record<string, number>;
  stage1Engine: Stage1Engine;
  stage1LatencyMs: number;
  aiWarning?: string;
}

export interface SanitizedAuditRecord {
  id: string;
  userId: string;
  title: string;
  category: DocumentCategory;
  redactedText: string;
  redactionCounts: Record<string, number>;
  analysis: AnalysisResult;
  telemetry: TelemetryData;
  createdAtMs: number;
}

export interface RemoteAppConfig {
  cloudModelName: string;
  preferOnDeviceRedaction: boolean;
  maxOnDeviceChars: number;
  defaultAnalysisFocus: "audit" | "summary" | "rewrite";
  source: "remote" | "default";
}

export interface SampleDocument {
  id: string;
  label: string;
  category: DocumentCategory;
  title: string;
  description: string;
  content: string;
}

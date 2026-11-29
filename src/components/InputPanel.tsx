import { useRef, useState } from "react";
import { Eraser, FileUp, Loader2, Play, Plus, Shield, UploadCloud, X } from "lucide-react";
import { SAMPLE_DOCUMENTS } from "../data/sampleDocs";
import type { DocumentCategory } from "../types/privacy";

interface InputPanelProps {
  title: string;
  category: DocumentCategory;
  rawText: string;
  selectedSampleId: string | null;
  customTerms: string[];
  newCustomTerm: string;
  focus: "audit" | "summary" | "rewrite";
  maxOnDeviceChars: number;
  isBusy: boolean;
  onTitleChange: (v: string) => void;
  onCategoryChange: (c: DocumentCategory) => void;
  onRawTextChange: (v: string) => void;
  onClearAll: () => void;
  onNewCustomTermChange: (v: string) => void;
  onAddCustomTerm: () => void;
  onRemoveCustomTerm: (term: string) => void;
  onFocusChange: (f: "audit" | "summary" | "rewrite") => void;
  onSelectSample: (sampleId: string) => void;
  onRunShieldOnly: () => void;
  onRunFullPipeline: () => void;
}

export function InputPanel({
  title,
  category,
  rawText,
  selectedSampleId,
  customTerms,
  newCustomTerm,
  focus,
  maxOnDeviceChars,
  isBusy,
  onTitleChange,
  onCategoryChange,
  onRawTextChange,
  onClearAll,
  onNewCustomTermChange,
  onAddCustomTerm,
  onRemoveCustomTerm,
  onFocusChange,
  onSelectSample,
  onRunShieldOnly,
  onRunFullPipeline,
}: InputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    const content = await file.text();
    onTitleChange(file.name.replace(/\.[^.]+$/, ""));
    onCategoryChange("custom");
    onRawTextChange(content.slice(0, 40000));
  };

  const charCount = rawText.length;
  const fitsLocally = charCount <= maxOnDeviceChars;

  return (
    <section
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        void handleFileUpload(file);
      }}
      className={`relative flex flex-col gap-3.5 rounded-xl border bg-white p-4 shadow-xs transition sm:p-5 ${
        isDragging
          ? "border-teal-500 ring-2 ring-teal-500/20"
          : "border-slate-200"
      }`}
    >
      {isDragging && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center rounded-xl bg-white/90 backdrop-blur-xs">
          <UploadCloud className="mb-2 h-8 w-8 text-teal-700" />
          <p className="text-xs font-semibold text-slate-900">
            Drop .txt, .md, .csv, or .json file to shield locally
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Input Document (Stays Local First)
          </h2>
          <p className="text-xs text-slate-500">
            Choose a sample, upload a file, or paste confidential text
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {rawText && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <Eraser className="h-3.5 w-3.5 text-slate-400" />
              <span>Clear</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <FileUp className="h-3.5 w-3.5 text-teal-700" />
            <span>Upload File</span>
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.md,.csv,.json"
          className="hidden"
          onChange={(e) => void handleFileUpload(e.target.files?.[0])}
        />
      </div>

      {/* 1-Click Sample Presets (flex-wrap so labels never truncate) */}
      <div>
        <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Sample Scenarios
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_DOCUMENTS.map((sample) => {
            const active = selectedSampleId === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => onSelectSample(sample.id)}
                title={sample.description}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "border-teal-600 bg-teal-50 text-teal-900"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                {sample.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <input
          type="text"
          aria-label="Document Title"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Document title..."
          className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
        />
        <select
          aria-label="Document Category"
          value={category}
          onChange={(e) => onCategoryChange(e.target.value as DocumentCategory)}
          className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none"
        >
          <option value="support">Support / Engineering</option>
          <option value="healthcare">Healthcare</option>
          <option value="legal">Legal / NDA</option>
          <option value="hr">HR / Recruiting</option>
          <option value="custom">Custom</option>
        </select>
      </div>

      <div className="space-y-1">
        <textarea
          aria-label="Sensitive source document text"
          value={rawText}
          onChange={(e) => onRawTextChange(e.target.value)}
          rows={11}
          placeholder="Paste sensitive notes, customer tickets, medical summaries, contracts, or drag & drop a file here..."
          className="w-full rounded-lg border border-slate-200 bg-slate-50/60 p-3 font-mono text-[12.5px] leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
        />
        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span>{charCount.toLocaleString()} characters</span>
          <span>
            {charCount === 0
              ? "Ready for input"
              : fitsLocally
                ? "Fits in local Gemini Nano context"
                : `Exceeds ${maxOnDeviceChars.toLocaleString()} chars — regex local + cloud AI`}
          </span>
        </div>
      </div>

      {/* Custom Redaction Terms */}
      <div className="space-y-2">
        <div className="flex gap-2">
          <input
            type="text"
            aria-label="Custom keyword to hide"
            value={newCustomTerm}
            onChange={(e) => onNewCustomTermChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onAddCustomTerm();
              }
            }}
            placeholder="Extra word or codename to hide (e.g., ProjectOrion)..."
            className="flex-1 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            onClick={onAddCustomTerm}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Mask Term</span>
          </button>
        </div>

        {customTerms.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {customTerms.map((term) => (
              <span
                key={term}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
              >
                {term}
                <button
                  type="button"
                  onClick={() => onRemoveCustomTerm(term)}
                  aria-label={`Remove ${term}`}
                  className="text-slate-500 hover:text-slate-900"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-3">
        <label className="flex items-center gap-1.5 text-xs text-slate-600">
          <span>Goal:</span>
          <select
            aria-label="Analysis Goal"
            value={focus}
            onChange={(e) =>
              onFocusChange(e.target.value as "audit" | "summary" | "rewrite")
            }
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-teal-600 focus:outline-none"
          >
            <option value="audit">Risk &amp; Compliance Audit</option>
            <option value="summary">Executive Summary</option>
            <option value="rewrite">Safe Client Rewrite</option>
          </select>
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isBusy || !rawText.trim()}
            onClick={onRunShieldOnly}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Shield className="h-3.5 w-3.5 text-teal-700" />
            <span>Mask Locally Only</span>
          </button>
          <button
            type="button"
            disabled={isBusy || !rawText.trim()}
            onClick={onRunFullPipeline}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            <span>{isBusy ? "Running Hybrid AI..." : "Protect Locally & Analyze"}</span>
          </button>
        </div>
      </div>
    </section>
  );
}

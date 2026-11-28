import { useRef } from "react";
import { Eraser, FileUp, Play, Plus, Shield, Sparkles, X } from "lucide-react";
import { SAMPLE_DOCUMENTS } from "../data/sampleDocs";
import type { DocumentCategory } from "../types/privacy";

interface InputPanelProps {
  title: string;
  category: DocumentCategory;
  rawText: string;
  customTerms: string[];
  newCustomTerm: string;
  focus: "audit" | "summary" | "rewrite";
  isBusy: boolean;
  onTitleChange: (v: string) => void;
  onCategoryChange: (c: DocumentCategory) => void;
  onRawTextChange: (v: string) => void;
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
  customTerms,
  newCustomTerm,
  focus,
  isBusy,
  onTitleChange,
  onCategoryChange,
  onRawTextChange,
  onNewCustomTermChange,
  onAddCustomTerm,
  onRemoveCustomTerm,
  onFocusChange,
  onSelectSample,
  onRunShieldOnly,
  onRunFullPipeline,
}: InputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    const content = await file.text();
    onTitleChange(file.name.replace(/\.[^.]+$/, ""));
    onRawTextChange(content.slice(0, 40000));
  };

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">
            1. Sensitive Source Document
          </h2>
          <p className="text-xs text-slate-400">
            Stays in browser RAM until masked locally
          </p>
        </div>
        <div className="flex items-center gap-2">
          {rawText && (
            <button
              type="button"
              onClick={() => onRawTextChange("")}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              <Eraser className="h-3.5 w-3.5 text-slate-400" />
              <span>Clear</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
          >
            <FileUp className="h-3.5 w-3.5 text-emerald-400" />
            <span>Import File</span>
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.md,.csv,.json"
          className="hidden"
          onChange={(e) => handleFileUpload(e.target.files?.[0])}
        />
      </div>

      {/* 1-Click Sample Presets */}
      <div className="flex flex-wrap gap-1.5">
        {SAMPLE_DOCUMENTS.map((sample) => (
          <button
            key={sample.id}
            type="button"
            onClick={() => onSelectSample(sample.id)}
            title={sample.description}
            className="rounded-lg border border-slate-700/80 bg-slate-950/70 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
          >
            {sample.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <input
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Document title..."
          className="sm:col-span-2 rounded-lg border border-slate-700/80 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500/60 focus:outline-none"
        />
        <select
          aria-label="Document Category"
          value={category}
          onChange={(e) => onCategoryChange(e.target.value as DocumentCategory)}
          className="rounded-lg border border-slate-700/80 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none"
        >
          <option value="support">Support / Engineering</option>
          <option value="healthcare">Healthcare</option>
          <option value="legal">Legal / NDA</option>
          <option value="hr">HR / Recruiting</option>
          <option value="custom">Custom</option>
        </select>
      </div>

      <textarea
        value={rawText}
        onChange={(e) => onRawTextChange(e.target.value)}
        rows={10}
        placeholder="Paste sensitive notes, customer tickets, medical summaries, contracts, or logs..."
        className="w-full rounded-xl border border-slate-700/80 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-slate-200 placeholder:text-slate-500 focus:border-emerald-500/60 focus:outline-none"
      />

      {/* Custom Redaction Terms */}
      <div className="space-y-2">
        <div className="flex gap-2">
          <input
            type="text"
            value={newCustomTerm}
            onChange={(e) => onNewCustomTermChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onAddCustomTerm();
              }
            }}
            placeholder="Add custom term or project codename to mask..."
            className="flex-1 rounded-lg border border-slate-700/80 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500/60 focus:outline-none"
          />
          <button
            type="button"
            onClick={onAddCustomTerm}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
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
                className="inline-flex items-center gap-1 rounded-md border border-purple-500/30 bg-purple-500/10 px-2 py-0.5 text-xs text-purple-200"
              >
                {term}
                <button
                  type="button"
                  onClick={() => onRemoveCustomTerm(term)}
                  className="text-purple-300 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <label className="flex items-center gap-1.5 text-xs text-slate-400">
          <span>Cloud Task:</span>
          <select
            value={focus}
            onChange={(e) =>
              onFocusChange(e.target.value as "audit" | "summary" | "rewrite")
            }
            className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200 focus:outline-none"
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Shield Only (Local)</span>
          </button>
          <button
            type="button"
            disabled={isBusy || !rawText.trim()}
            onClick={onRunFullPipeline}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isBusy ? (
              <Sparkles className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            <span>{isBusy ? "Running Hybrid AI..." : "Shield & Analyze"}</span>
          </button>
        </div>
      </div>
    </section>
  );
}

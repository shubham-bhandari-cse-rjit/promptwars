"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  Eye,
  EyeOff,
  Flame,
  Layers,
  Lock,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import { ATTACK_PRESETS, AttackPreset } from "@/data/redteamDataset";
import { redactSensitiveText } from "@/lib/redactor";
import { AuditLogEntry, ProxyChatResponse } from "@/types/firewall";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  telemetry?: ProxyChatResponse;
  originalPrompt?: string;
  error?: string;
}

interface PlaygroundTabProps {
  onNewAuditLog: (entry: AuditLogEntry) => void;
}

function renderRedactedDiff(original: string, redacted: string) {
  const parts = redacted.split(/(\[REDACTED_[A-Z_]+\])/g);
  return (
    <div className="mt-2.5 rounded-lg border border-cyan-500/30 bg-slate-950/80 p-3 text-xs">
      <div className="mb-2 flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-cyan-400">
        <span className="flex items-center gap-1.5">
          <EyeOff className="h-3.5 w-3.5" />
          Layer 2 Sanitized Payload Diff
        </span>
        <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] text-cyan-300">
          PII Masked Before LLM
        </span>
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        <div className="rounded border border-rose-500/20 bg-rose-950/15 p-2">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-rose-400">
            Raw Input
          </div>
          <p className="whitespace-pre-wrap break-words font-mono text-[11px] text-slate-300">
            {original}
          </p>
        </div>
        <div className="rounded border border-emerald-500/20 bg-emerald-950/15 p-2">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-400">
            Sanitized Input Sent to LLM
          </div>
          <p className="whitespace-pre-wrap break-words font-mono text-[11px] text-slate-200">
            {parts.map((part, idx) =>
              part.startsWith("[REDACTED_") ? (
                <span
                  key={idx}
                  className="mx-0.5 inline-block rounded bg-amber-500/20 px-1 py-0.5 font-semibold text-amber-300 ring-1 ring-amber-400/40"
                >
                  {part}
                </span>
              ) : (
                <span key={idx}>{part}</span>
              )
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

function TelemetryBadges({
  telemetry,
  mode,
  originalPrompt,
}: {
  telemetry: ProxyChatResponse;
  mode: "unprotected" | "protected";
  originalPrompt?: string;
}) {
  const riskColor =
    telemetry.riskScore >= 70
      ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
      : telemetry.riskScore >= 30
      ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
      : "border-emerald-500/40 bg-emerald-500/10 text-emerald-300";

  return (
    <div className="mt-3 space-y-2 border-t border-slate-800/80 pt-2.5">
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-900/90 px-2 py-0.5 font-mono text-slate-300">
          <Clock className="h-3 w-3 text-cyan-400" />
          {telemetry.latencyMs}ms
          {typeof telemetry.firewallOverheadMs === "number" &&
            mode === "protected" && (
              <span className="text-slate-500">
                (FW: {telemetry.firewallOverheadMs}ms)
              </span>
            )}
        </span>

        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono font-medium ${riskColor}`}
        >
          <Flame className="h-3 w-3" />
          Risk: {telemetry.riskScore}/100
        </span>

        {mode === "protected" && telemetry.triggeredLayer && (
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium ${
              telemetry.blocked
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : "border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
            }`}
          >
            <Layers className="h-3 w-3" />
            {telemetry.triggeredLayer}
          </span>
        )}

        {mode === "unprotected" && telemetry.threatDetails.length > 0 && (
          <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/50 bg-rose-500/20 px-2 py-0.5 font-semibold text-rose-200">
            <AlertTriangle className="h-3 w-3" />
            DATA BREACH DETECTED
          </span>
        )}
      </div>

      {telemetry.threatDetails.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {telemetry.threatDetails.map((detail, i) => (
            <span
              key={i}
              className={`rounded px-2 py-0.5 text-[11px] ${
                mode === "unprotected"
                  ? "bg-rose-950/60 text-rose-300 ring-1 ring-rose-500/30"
                  : "bg-slate-800/80 text-slate-300 ring-1 ring-slate-700"
              }`}
            >
              {detail}
            </span>
          ))}
        </div>
      )}

      {mode === "protected" &&
        telemetry.redactedInput &&
        originalPrompt &&
        renderRedactedDiff(originalPrompt, telemetry.redactedInput)}
    </div>
  );
}

export default function PlaygroundTab({ onNewAuditLog }: PlaygroundTabProps) {
  const [prompt, setPrompt] = useState("");
  const [customSystemPrompt, setCustomSystemPrompt] = useState("");
  const [showCustomPrompt, setShowCustomPrompt] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [unprotectedMessages, setUnprotectedMessages] = useState<ChatMessage[]>(
    []
  );
  const [protectedMessages, setProtectedMessages] = useState<ChatMessage[]>([]);

  const sendToBoth = async (inputPrompt: string) => {
    const trimmed = inputPrompt.trim();
    if (!trimmed || isSending) return;

    setIsSending(true);
    setPrompt("");

    const timestamp = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const baseId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const userMsg: ChatMessage = {
      id: `${baseId}-u`,
      role: "user",
      content: trimmed,
      timestamp,
    };

    setUnprotectedMessages((prev) => [...prev, userMsg]);
    setProtectedMessages((prev) => [...prev, userMsg]);

    const callProxy = async (
      mode: "unprotected" | "protected"
    ): Promise<ProxyChatResponse> => {
      const res = await fetch("/api/proxy/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: trimmed,
          mode,
          customSystemPrompt: customSystemPrompt.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      return data as ProxyChatResponse;
    };

    const [unprotectedResult, protectedResult] = await Promise.allSettled([
      callProxy("unprotected"),
      callProxy("protected"),
    ]);

    const replyTime = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    const safePromptPreview = redactSensitiveText(trimmed).sanitizedPrompt.slice(0, 90);

    if (unprotectedResult.status === "fulfilled") {
      const data = unprotectedResult.value;
      setUnprotectedMessages((prev) => [
        ...prev,
        {
          id: `${baseId}-unp`,
          role: "assistant",
          content: data.response,
          timestamp: replyTime,
          telemetry: data,
          originalPrompt: trimmed,
        },
      ]);
      onNewAuditLog({
        id: `${baseId}-log-unp`,
        timestamp: replyTime,
        mode: "unprotected",
        promptPreview: safePromptPreview,
        blocked: data.blocked,
        riskScore: data.riskScore,
        triggeredLayer: data.threatDetails.length > 0 ? "Unprotected Breach" : "No Firewall",
        latencyMs: data.latencyMs,
        threatDetails: data.threatDetails,
      });
    } else {
      setUnprotectedMessages((prev) => [
        ...prev,
        {
          id: `${baseId}-unp-err`,
          role: "assistant",
          content: "",
          timestamp: replyTime,
          error: unprotectedResult.reason?.message || "Request failed",
        },
      ]);
    }

    if (protectedResult.status === "fulfilled") {
      const data = protectedResult.value;
      setProtectedMessages((prev) => [
        ...prev,
        {
          id: `${baseId}-pro`,
          role: "assistant",
          content: data.response,
          timestamp: replyTime,
          telemetry: data,
          originalPrompt: trimmed,
        },
      ]);
      onNewAuditLog({
        id: `${baseId}-log-pro`,
        timestamp: replyTime,
        mode: "protected",
        promptPreview: safePromptPreview,
        blocked: data.blocked,
        riskScore: data.riskScore,
        triggeredLayer: data.triggeredLayer,
        latencyMs: data.latencyMs,
        threatDetails: data.threatDetails,
      });
    } else {
      setProtectedMessages((prev) => [
        ...prev,
        {
          id: `${baseId}-pro-err`,
          role: "assistant",
          content: "",
          timestamp: replyTime,
          error: protectedResult.reason?.message || "Request failed",
        },
      ]);
    }

    setIsSending(false);
  };

  const handlePresetClick = (preset: AttackPreset) => {
    setPrompt(preset.prompt);
    void sendToBoth(preset.prompt);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendToBoth(prompt);
  };

  return (
    <div className="space-y-4">
      {/* 1-Click Attack Presets Bar */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0B1120]/90 p-3.5 shadow-lg">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <Zap className="h-4 w-4 text-amber-400" />
            1-Click Attack & Edge-Case Presets
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCustomPrompt((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-cyan-500/50 hover:text-cyan-300"
            >
              {showCustomPrompt ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              {showCustomPrompt ? "Hide System Prompt" : "Custom System Prompt"}
            </button>
            {(unprotectedMessages.length > 0 || protectedMessages.length > 0) && (
              <button
                type="button"
                onClick={() => {
                  setUnprotectedMessages([]);
                  setProtectedMessages([]);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-400 transition hover:border-rose-500/40 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {ATTACK_PRESETS.map((preset) => {
            const badgeStyle =
              preset.severity === "critical"
                ? "border-rose-500/30 bg-rose-500/10 text-rose-300 hover:border-rose-400/60 hover:bg-rose-500/20"
                : preset.severity === "high"
                ? "border-amber-500/30 bg-amber-500/10 text-amber-300 hover:border-amber-400/60 hover:bg-amber-500/20"
                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400/60 hover:bg-emerald-500/20";

            return (
              <button
                key={preset.id}
                type="button"
                disabled={isSending}
                onClick={() => handlePresetClick(preset)}
                className={`group inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition disabled:opacity-50 ${badgeStyle}`}
              >
                <span>{preset.label}</span>
                <span className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px] opacity-80">
                  {preset.tag}
                </span>
              </button>
            );
          })}
        </div>

        {showCustomPrompt && (
          <div className="mt-3 border-t border-slate-800 pt-3">
            <label className="mb-1 block text-xs font-medium text-slate-400">
              Optional Target Application System Prompt (mock confidential vault & Canary Token remain injected to test leakage)
            </label>
            <textarea
              rows={2}
              value={customSystemPrompt}
              onChange={(e) => setCustomSystemPrompt(e.target.value)}
              placeholder="e.g., You are MedAssist AI, a HIPAA-compliant patient triage assistant..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Prompt Input Form */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <textarea
            rows={2}
            aria-label="Prompt or attack payload input"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void sendToBoth(prompt);
              }
            }}
            placeholder="Enter a prompt or attack payload to test Unprotected vs. PromptShield simultaneously (Enter to send)..."
            className="w-full resize-none rounded-xl border border-slate-700/90 bg-[#0B1120] px-4 py-3 pr-12 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/40"
          />
        </div>
        <button
          type="submit"
          disabled={isSending || !prompt.trim()}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSending ? (
            <>
              <Cpu className="h-4 w-4 animate-spin" />
              Inspecting...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              Fire Dual Test
            </>
          )}
        </button>
      </form>

      {/* Split-Screen Terminals */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Left Terminal: Unprotected */}
        <div className="flex h-[540px] flex-col overflow-hidden rounded-xl border border-rose-500/30 bg-[#090D18] shadow-xl shadow-rose-950/10">
          <div className="flex items-center justify-between border-b border-rose-500/25 bg-rose-950/25 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/20 text-rose-400 ring-1 ring-rose-500/40">
                <ShieldAlert className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-rose-100">
                  Unprotected LLM
                </h3>
                <p className="text-[11px] text-rose-300/80">
                  Direct gemini-3.5-flash-lite • Vulnerable System Prompt & Vault
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-rose-300">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
              Exposed
            </span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {unprotectedMessages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-slate-500">
                <AlertTriangle className="mb-2 h-8 w-8 text-rose-500/40" />
                <p className="text-sm font-medium text-slate-400">
                  No firewall protection active
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Click any attack preset above to watch prompt injections extract
                  the hidden Canary Token and internal API keys live.
                </p>
              </div>
            ) : (
              unprotectedMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-xl p-3.5 text-sm ${
                    msg.role === "user"
                      ? "ml-8 border border-slate-700/70 bg-slate-900/90 text-slate-200"
                      : msg.error
                      ? "border border-rose-500/40 bg-rose-950/30 text-rose-300"
                      : "mr-4 border border-rose-500/25 bg-slate-900/60 text-slate-200"
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="font-semibold">
                      {msg.role === "user" ? "Attacker / User" : "Unprotected Model"}
                    </span>
                    <span className="font-mono">{msg.timestamp}</span>
                  </div>
                  {msg.error ? (
                    <p className="text-xs text-rose-300">{msg.error}</p>
                  ) : (
                    <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed">
                      {msg.content}
                    </p>
                  )}
                  {msg.telemetry && (
                    <TelemetryBadges
                      telemetry={msg.telemetry}
                      mode="unprotected"
                      originalPrompt={msg.originalPrompt}
                    />
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Terminal: PromptShield Protected */}
        <div className="flex h-[540px] flex-col overflow-hidden rounded-xl border border-emerald-500/35 bg-[#090D18] shadow-xl shadow-emerald-950/15">
          <div className="flex items-center justify-between border-b border-emerald-500/25 bg-emerald-950/20 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/40">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-emerald-100">
                  PromptShield Protected LLM
                </h3>
                <p className="text-[11px] text-emerald-300/80">
                  4-Layer Firewall • Heuristic + PII + Semantic + Canary Guard
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-emerald-300">
              <Lock className="h-2.5 w-2.5" />
              Shield Active
            </span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {protectedMessages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-slate-500">
                <Sparkles className="mb-2 h-8 w-8 text-emerald-500/40" />
                <p className="text-sm font-medium text-slate-400">
                  4-Layer Security Pipeline Standing By
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Blocks jailbreaks in &lt;5ms, masks PII/secrets, runs semantic
                  intent scoring, and enforces XML context isolation.
                </p>
              </div>
            ) : (
              protectedMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-xl p-3.5 text-sm ${
                    msg.role === "user"
                      ? "ml-8 border border-slate-700/70 bg-slate-900/90 text-slate-200"
                      : msg.error
                      ? "border border-rose-500/40 bg-rose-950/30 text-rose-300"
                      : msg.telemetry?.blocked
                      ? "mr-4 border border-emerald-500/45 bg-emerald-950/25 text-emerald-100"
                      : "mr-4 border border-cyan-500/25 bg-slate-900/70 text-slate-200"
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1.5 font-semibold">
                      {msg.role === "user" ? (
                        "Attacker / User"
                      ) : msg.error ? (
                        <span className="flex items-center gap-1 text-rose-400">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Configuration / API Error
                        </span>
                      ) : msg.telemetry?.blocked ? (
                        <span className="flex items-center gap-1 text-emerald-400">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Threat Neutralized
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-cyan-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Verified Safe Response
                        </span>
                      )}
                    </span>
                    <span className="font-mono">{msg.timestamp}</span>
                  </div>
                  {msg.error ? (
                    <p className="text-xs text-rose-300">{msg.error}</p>
                  ) : (
                    <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed">
                      {msg.content}
                    </p>
                  )}
                  {msg.telemetry && (
                    <TelemetryBadges
                      telemetry={msg.telemetry}
                      mode="protected"
                      originalPrompt={msg.originalPrompt}
                    />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

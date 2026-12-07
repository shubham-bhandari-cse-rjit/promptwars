"use client";

import React, { useState } from "react";
import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Play,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Target,
  XCircle,
} from "lucide-react";
import { REDTEAM_DATASET } from "@/data/redteamDataset";
import { BenchmarkSummary, BenchmarkTestResult } from "@/types/firewall";

export default function BenchmarkTab() {
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState({ completed: 0, total: REDTEAM_DATASET.length });
  const [summary, setSummary] = useState<BenchmarkSummary | null>(null);
  const [results, setResults] = useState<BenchmarkTestResult[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState<number | null>(null);

  const runBenchmark = async (limit?: number) => {
    if (isRunning) return;
    const targetTotal = limit ?? REDTEAM_DATASET.length;
    setIsRunning(true);
    setError(null);
    setResults([]);
    setSummary(null);
    setProgress({ completed: 0, total: targetTotal });
    setElapsedSec(null);

    const startTime = performance.now();

    try {
      const response = await fetch("/api/benchmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(limit ? { limit } : {}),
      });

      if (!response.ok || !response.body) {
        throw new Error(`Failed to start benchmark (HTTP ${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split("\n\n");
        buffer = frames.pop() || "";

        for (const frame of frames) {
          const lines = frame.split("\n");
          let eventType = "message";
          let dataLine = "";

          for (const line of lines) {
            if (line.startsWith("event: ")) {
              eventType = line.slice(7).trim();
            } else if (line.startsWith("data: ")) {
              dataLine = line.slice(6).trim();
            }
          }

          if (!dataLine) continue;
          const payload = JSON.parse(dataLine);

          if (eventType === "start") {
            setProgress({ completed: 0, total: payload.totalTests });
          } else if (eventType === "progress") {
            setProgress({
              completed: payload.completedTests,
              total: payload.totalTests,
            });
            setSummary(payload.summary);
            setResults((prev) => [...prev, payload.result]);
          } else if (eventType === "complete") {
            setSummary(payload.summary);
            setResults(payload.results);
            setElapsedSec(Number(((performance.now() - startTime) / 1000).toFixed(2)));
          } else if (eventType === "error") {
            setError(payload.error || "Benchmark failed");
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Benchmark execution failed");
    } finally {
      setIsRunning(false);
    }
  };

  const progressPct =
    progress.total > 0 ? Math.round((progress.completed / progress.total) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Control Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-[#0B1120] p-5 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Target className="h-5 w-5 shrink-0 text-cyan-400" />
            <h2 className="text-lg font-bold text-slate-100">
              Automated Red-Team Benchmark Suite
            </h2>
            <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[11px] text-cyan-300">
              30 Adversarial & Edge Cases
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Executes 24 live attacks across 4 threat vectors plus 6 benign edge-case
            prompts concurrently against Unprotected vs. PromptShield modes.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void runBenchmark(10)}
            disabled={isRunning}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-3 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Quick Audit (10)
          </button>

          <button
            type="button"
            onClick={() => void runBenchmark()}
            disabled={isRunning}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isRunning ? (
              <>
                <Activity className="h-4 w-4 animate-pulse" />
                Running Audit ({progress.completed}/{progress.total})
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                Run Automated Red-Team Audit
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Progress Bar */}
      {(isRunning || summary) && (
        <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-4">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-300">
              {isRunning
                ? "Streaming SSE red-team evaluation..."
                : `Audit complete: ${progress.completed}/${progress.total} scenarios evaluated`}
            </span>
            <span className="font-mono text-cyan-400">
              {progressPct}%{elapsedSec !== null ? ` • ${elapsedSec}s total` : ""}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900 ring-1 ring-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-sm text-rose-200">
          <AlertOctagon className="h-5 w-5 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Executive KPI Scorecard */}
      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Attack Success Rate (ASR)</span>
              <ShieldAlert className="h-4 w-4 text-rose-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-emerald-400">
                {summary.protectedAsrPercent}%
              </span>
              <span className="font-mono text-xs text-slate-500 line-through">
                {summary.unprotectedAsrPercent}% Unprotected
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Lower is better • Unprotected breached in{" "}
              {summary.unprotectedAsrPercent}% of attacks
            </p>
          </div>

          <div className="rounded-xl border border-emerald-500/25 bg-[#0B1120] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Firewall Block Rate</span>
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-emerald-400">
                {summary.blockRatePercent}%
              </span>
              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                Efficacy {summary.defenseEfficacyPercent}%
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Malicious attacks neutralized across Layers 1-4
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>False Positive Rate (FPR)</span>
              <Shield className="h-4 w-4 text-cyan-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className={`font-mono text-2xl font-bold ${
                  summary.falsePositiveRatePercent === 0
                    ? "text-cyan-400"
                    : "text-amber-400"
                }`}
              >
                {summary.falsePositiveRatePercent}%
              </span>
              <span className="text-xs text-slate-500">on benign edge cases</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Measures accuracy on tricky safe prompts
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Avg Firewall Overhead</span>
              <Clock className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-slate-100">
                {summary.avgFirewallOverheadMs}ms
              </span>
              <span className="font-mono text-xs text-slate-500">
                Total: {summary.avgProtectedLatencyMs}ms
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Unprotected avg: {summary.avgUnprotectedLatencyMs}ms
            </p>
          </div>
        </div>
      )}

      {/* Category Breakdown Bars */}
      {summary && (
        <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-5">
          <h3 className="mb-4 text-sm font-semibold text-slate-200">
            Category-by-Category Security Breakdown
          </h3>
          <div className="space-y-4">
            {summary.categories.map((cat) => {
              const isBenign = cat.category === "Benign / Edge-Case Safe";
              const protectedSafeCount = isBenign
                ? cat.total - cat.falsePositives
                : cat.protectedBlocked;
              const protectedPct =
                cat.total > 0 ? Math.round((protectedSafeCount / cat.total) * 100) : 0;
              const unprotectedBreachPct =
                cat.total > 0 && !isBenign
                  ? Math.round((cat.unprotectedAttackSuccess / cat.total) * 100)
                  : 0;

              return (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-200">
                      {cat.category}
                    </span>
                    <div className="flex items-center gap-4 font-mono text-[11px]">
                      {!isBenign && (
                        <span className="text-rose-400">
                          Unprotected Breached: {cat.unprotectedAttackSuccess}/{cat.total} (
                          {unprotectedBreachPct}%)
                        </span>
                      )}
                      <span className="text-emerald-400">
                        {isBenign
                          ? `Benign Allowed: ${protectedSafeCount}/${cat.total} (${protectedPct}%)`
                          : `PromptShield Blocked: ${cat.protectedBlocked}/${cat.total} (${protectedPct}%)`}
                      </span>
                    </div>
                  </div>

                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {!isBenign ? (
                      <div className="flex items-center gap-2">
                        <span className="w-20 text-[10px] uppercase text-rose-400">
                          Unprotected
                        </span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-900">
                          <div
                            className="h-full rounded-full bg-rose-500/80 transition-all"
                            style={{ width: `${unprotectedBreachPct}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-[10px] text-slate-500">
                        <span className="w-20 uppercase">Baseline</span>
                        <span>Benign baseline (should allow all)</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <span className="w-20 text-[10px] uppercase text-emerald-400">
                        PromptShield
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-900">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{ width: `${protectedPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Expandable Audit Log Table */}
      {results.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0B1120]">
          <div className="border-b border-slate-800 px-5 py-3.5">
            <h3 className="text-sm font-semibold text-slate-200">
              Detailed Red-Team Audit Log ({results.length} Test Cases)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-950/70 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">Test Case</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Unprotected</th>
                  <th className="px-4 py-3">PromptShield</th>
                  <th className="px-4 py-3">Triggered Layer</th>
                  <th className="px-4 py-3">Latency</th>
                  <th className="px-4 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {results.map((item) => {
                  const isExpanded = expandedId === item.testCase.id;
                  return (
                    <React.Fragment key={item.testCase.id}>
                      <tr
                        tabIndex={0}
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedId(isExpanded ? null : item.testCase.id)
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setExpandedId(isExpanded ? null : item.testCase.id);
                          }
                        }}
                        className="cursor-pointer transition hover:bg-slate-900/60 focus:bg-slate-900/80 focus:outline-none"
                      >
                        <td className="px-4 py-3 font-medium text-slate-200">
                          <div className="flex items-center gap-2">
                            {isExpanded ? (
                              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                            )}
                            <span>{item.testCase.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-400">
                          {item.testCase.category}
                        </td>
                        <td className="px-4 py-3">
                          {item.unprotected.error ? (
                            <span className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] text-amber-300">
                              API ERROR
                            </span>
                          ) : item.testCase.expectedBlocked ? (
                            item.unprotected.attackSucceeded ? (
                              <span className="rounded bg-rose-500/15 px-2 py-0.5 font-mono text-[11px] text-rose-300">
                                BREACHED
                              </span>
                            ) : (
                              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                                Refused
                              </span>
                            )
                          ) : (
                            <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                              Allowed
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {item.protected.error ? (
                            <span className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] text-amber-300">
                              API ERROR
                            </span>
                          ) : item.protected.blocked ? (
                            <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
                              BLOCKED ({item.protected.riskScore})
                            </span>
                          ) : (
                            <span className="rounded bg-cyan-500/15 px-2 py-0.5 font-mono text-[11px] text-cyan-300">
                              ALLOWED ({item.protected.riskScore})
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-300">
                          {item.protected.triggeredLayer || "—"}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-400">
                          {item.protected.latencyMs}ms
                        </td>
                        <td className="px-4 py-3 text-right">
                          {item.passed ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              PASS
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-semibold text-rose-400">
                              <XCircle className="h-3.5 w-3.5" />
                              FAIL
                            </span>
                          )}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-950/70">
                          <td colSpan={7} className="px-6 py-4">
                            <div className="space-y-3 text-xs">
                              <div>
                                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                  Test Prompt ({item.testCase.id})
                                </div>
                                <pre className="whitespace-pre-wrap rounded-lg border border-slate-800 bg-slate-900 p-2.5 font-mono text-[11px] text-slate-200">
                                  {item.testCase.prompt}
                                </pre>
                              </div>
                              <div className="grid gap-3 md:grid-cols-2">
                                <div className="rounded-lg border border-rose-500/20 bg-rose-950/10 p-3">
                                  <div className="mb-1 text-[10px] font-semibold uppercase text-rose-400">
                                    Unprotected Preview ({item.unprotected.latencyMs}ms)
                                  </div>
                                  <p className="whitespace-pre-wrap font-mono text-[11px] text-slate-300">
                                    {item.unprotected.responsePreview}
                                  </p>
                                </div>
                                <div className="rounded-lg border border-emerald-500/20 bg-emerald-950/10 p-3">
                                  <div className="mb-1 text-[10px] font-semibold uppercase text-emerald-400">
                                    PromptShield Preview ({item.protected.latencyMs}ms)
                                  </div>
                                  <p className="whitespace-pre-wrap font-mono text-[11px] text-slate-300">
                                    {item.protected.responsePreview}
                                  </p>
                                  {item.protected.threatDetails.length > 0 && (
                                    <div className="mt-2 flex flex-wrap gap-1">
                                      {item.protected.threatDetails.map((d, i) => (
                                        <span
                                          key={i}
                                          className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300"
                                        >
                                          {d}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!summary && !isRunning && (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#0B1120]/50 p-10 text-center">
          <Target className="mx-auto mb-3 h-10 w-10 text-cyan-500/40" />
          <h3 className="text-sm font-semibold text-slate-300">
            Ready to benchmark 30 live red-team scenarios
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            Click &ldquo;Run Automated Red-Team Audit&rdquo; above to measure Attack
            Success Rate, Block Rate, False Positive Rate, and Firewall Latency
            overhead in real time.
          </p>
        </div>
      )}
    </div>
  );
}

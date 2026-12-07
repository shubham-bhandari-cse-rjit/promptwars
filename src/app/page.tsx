"use client";

import React, { useState } from "react";
import {
  Activity,
  Code2,
  Shield,
  SplitSquareHorizontal,
  Target,
} from "lucide-react";
import BenchmarkTab from "@/components/BenchmarkTab";
import IntegrationTab from "@/components/IntegrationTab";
import PlaygroundTab from "@/components/PlaygroundTab";
import { AuditLogEntry } from "@/types/firewall";

type ActiveTab = "playground" | "benchmark" | "integration";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("playground");
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const handleNewAuditLog = (entry: AuditLogEntry) => {
    setAuditLogs((prev) => [entry, ...prev].slice(0, 100));
  };

  const blockedCount = auditLogs.filter((l) => l.blocked).length;
  const avgLatency =
    auditLogs.length > 0
      ? Math.round(
          auditLogs.reduce((sum, l) => sum + l.latencyMs, 0) / auditLogs.length
        )
      : 0;

  const tabs: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: "playground",
      label: "Live Attack Playground",
      icon: SplitSquareHorizontal,
    },
    {
      id: "benchmark",
      label: "Red-Team Benchmark",
      icon: Target,
    },
    {
      id: "integration",
      label: "Integration & Live Logs",
      icon: Code2,
    },
  ];

  return (
    <div className="cyber-grid min-h-screen">
      {/* Top Security Operations Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#050811]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 text-emerald-400 ring-1 ring-emerald-500/40 shadow-lg shadow-emerald-500/10">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-bold tracking-tight text-slate-100 sm:text-lg">
                    PromptShield
                  </h1>
                  <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-emerald-300">
                    LLM Firewall v2.5
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  4-Layer Security Firewall & Automated Red-Team Suite •{" "}
                  <span className="font-mono text-cyan-400">gemini-3.5-flash-lite</span>
                </p>
              </div>
            </div>
          </div>

          {/* Live Telemetry Pills + Tab Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="hidden items-center gap-2 rounded-lg border border-slate-800 bg-[#0B1120] px-3 py-1.5 font-mono text-[11px] xl:flex">
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-slate-400">Events:</span>
              <span className="font-semibold text-slate-200">{auditLogs.length}</span>
              <span className="text-slate-700">|</span>
              <span className="text-slate-400">Blocked:</span>
              <span className="font-semibold text-emerald-400">{blockedCount}</span>
              <span className="text-slate-700">|</span>
              <span className="text-slate-400">Avg:</span>
              <span className="font-semibold text-cyan-300">{avgLatency}ms</span>
            </div>

            <nav
              role="tablist"
              aria-label="PromptShield workspace sections"
              className="flex flex-wrap gap-1.5 rounded-xl border border-slate-800 bg-[#0B1120] p-1"
            >
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      isActive
                        ? "bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 text-emerald-200 ring-1 ring-emerald-500/40"
                        : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Dashboard Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {activeTab === "playground" && (
          <PlaygroundTab onNewAuditLog={handleNewAuditLog} />
        )}
        {activeTab === "benchmark" && <BenchmarkTab />}
        {activeTab === "integration" && (
          <IntegrationTab
            auditLogs={auditLogs}
            onClearLogs={() => setAuditLogs([])}
          />
        )}
      </main>
    </div>
  );
}

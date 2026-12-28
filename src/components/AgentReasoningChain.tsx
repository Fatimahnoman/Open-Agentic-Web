"use client";

import { useState, useSyncExternalStore } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Cpu,
  GitBranch,
  MessageSquare,
  ShieldCheck,
  Terminal,
  Wrench,
  XCircle,
} from "lucide-react";
import type { ChainStep, ChainStepStatus } from "@/lib/agent-chain";
import { formatLatency } from "@/lib/agent-chain";
import type { LogEntry } from "./ActivityLog";

type Props = {
  steps: ChainStep[];
  turnActive: boolean;
  logs: LogEntry[];
  onClear: () => void;
};

function badgeStyle(step: ChainStep): string {
  if (step.badge === "PENDING CONFIRMATION") {
    return "border-amber-400/30 bg-amber-400/15 text-amber-200";
  }
  if (step.badge === "CONFIRMED") {
    return "border-emerald-400/35 bg-emerald-500/15 text-emerald-200";
  }
  if (step.badge === "CANCELLED") {
    return "border-rose-400/25 bg-rose-500/10 text-rose-200/85";
  }
  if (step.status === "error" || step.badge === "ERROR" || step.badge === "NOT SAVED") {
    return "border-rose-400/30 bg-rose-500/15 text-rose-200";
  }
  if (step.kind === "tool" || step.badge === "READ") {
    return "border-emerald-400/25 bg-emerald-500/10 text-emerald-300";
  }
  if (step.kind === "user") {
    return "border-sky-400/25 bg-sky-500/10 text-sky-200";
  }
  return "border-violet-400/25 bg-violet-500/12 text-violet-200";
}

function NodeIcon({ step }: { step: ChainStep }) {
  if (step.status === "cancelled" || step.status === "error") {
    return <XCircle className="h-3 w-3 text-white" />;
  }
  switch (step.kind) {
    case "user":
      return <MessageSquare className="h-2.5 w-2.5 text-sky-950" />;
    case "llm":
      return <Cpu className="h-3 w-3 text-white" />;
    case "tool":
      return <Wrench className="h-2.5 w-2.5 text-emerald-950" />;
    case "gate":
      return step.status === "done" ? (
        <Check className="h-3 w-3 text-emerald-950" />
      ) : (
        <ShieldCheck className="h-3 w-3 text-amber-950" />
      );
    case "final":
      return <Check className="h-3 w-3 text-emerald-300" />;
  }
}

function dotClasses(status: ChainStepStatus, kind: ChainStep["kind"]): string {
  if (status === "cancelled") return "bg-rose-500/70 ring-4 ring-rose-500/10";
  if (status === "error") return "bg-rose-500 ring-4 ring-rose-500/15";
  if (kind === "user") return "bg-sky-400 ring-4 ring-sky-400/15 shadow-[0_0_14px_rgba(56,189,248,0.65)]";
  if (kind === "llm") {
    return status === "active"
      ? "bg-violet-500 ring-4 ring-violet-500/25 shadow-[0_0_18px_rgba(139,92,246,0.85)] animate-pulse"
      : "bg-violet-400 ring-4 ring-violet-400/15";
  }
  if (kind === "tool") {
    return status === "active"
      ? "bg-emerald-400 ring-4 ring-emerald-400/25 shadow-[0_0_18px_rgba(16,185,129,0.8)] animate-pulse"
      : "bg-emerald-400 ring-4 ring-emerald-400/15 shadow-[0_0_12px_rgba(16,185,129,0.5)]";
  }
  if (kind === "gate") {
    if (status === "done") return "bg-emerald-400 ring-4 ring-emerald-400/20 shadow-[0_0_14px_rgba(16,185,129,0.65)]";
    return "bg-amber-400 ring-4 ring-amber-400/20 shadow-[0_0_14px_rgba(251,191,36,0.55)]";
  }
  return "bg-emerald-500/20 border border-emerald-400/50";
}

const LOG_TAG_CLASS: Record<string, string> = {
  read: "text-sky-300",
  write: "text-violet-300",
  pending: "text-amber-300",
  confirmed: "text-emerald-300",
  error: "text-rose-300",
  system: "text-slate-500",
};

function subscribeDesktopMedia(onStoreChange: () => void) {
  const mql = window.matchMedia("(min-width: 1024px)");
  mql.addEventListener("change", onStoreChange);
  return () => mql.removeEventListener("change", onStoreChange);
}

function getDesktopSnapshot() {
  return window.matchMedia("(min-width: 1024px)").matches;
}

export default function AgentReasoningChain({ steps, turnActive, logs, onClear }: Props) {
  const isDesktop = useSyncExternalStore(subscribeDesktopMedia, getDesktopSnapshot, () => true);
  const [manualExpanded, setManualExpanded] = useState<boolean | null>(null);
  const [rawOpen, setRawOpen] = useState(false);
  const expanded = manualExpanded ?? isDesktop;
  const toggleExpanded = () => setManualExpanded(!expanded);

  return (
    <aside
      aria-label="Agent Reasoning Chain"
      className="cosmic-glass-strong fixed bottom-24 right-3 z-40 w-[calc(100vw-1.5rem)] max-w-[336px] overflow-hidden rounded-2xl sm:right-5 sm:max-w-[344px]"
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] px-3 py-2.5">
        <button
          type="button"
          onClick={toggleExpanded}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
          aria-expanded={expanded}
        >
          <span className="flex h-6 w-6 flex-none items-center justify-center rounded-lg bg-gradient-to-br from-violet-600/40 to-sky-500/30 text-violet-200 ring-1 ring-violet-400/25">
            <GitBranch className="h-3.5 w-3.5" />
          </span>
          <span className="truncate text-xs font-semibold text-white">Agent Reasoning Chain</span>
          {turnActive && <span className="h-1.5 w-1.5 flex-none rounded-full bg-violet-400 pulse-dot" />}
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onClear}
            className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] font-medium text-slate-300 transition hover:border-violet-400/35 hover:text-white"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={toggleExpanded}
            aria-label={expanded ? "Minimize reasoning chain" : "Expand reasoning chain"}
            className="rounded-md p-1 text-slate-400 transition hover:bg-white/5 hover:text-white"
          >
            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {expanded && (
        <>
          <div className="max-h-[36vh] overflow-y-auto px-3.5 py-3">
            {steps.length === 0 ? (
              <div className="py-2 text-center">
                <div className="mx-auto flex w-fit items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-sky-400" />
                  <span className="h-px w-4 bg-violet-400/40" />
                  <span className="h-2 w-2 rounded-full bg-violet-400" />
                  <span className="h-px w-4 bg-emerald-400/40" />
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span className="h-px w-4 bg-amber-400/40" />
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                </div>
                <p className="mt-2.5 text-[11px] leading-5 text-slate-400">
                  Ask SFlyra&apos;s AI below — each prompt, LLM call, tool run and confirmation lights up here live.
                </p>
              </div>
            ) : (
              <ol className="relative space-y-0">
                {steps.map((step, index) => {
                  const isLast = index === steps.length - 1;
                  const latency = formatLatency(step.latencyMs);
                  const nextActive = !isLast && steps.slice(index + 1).some((s) => s.status === "active" || s.status === "pending");
                  return (
                    <li key={step.id} className="relative pb-3.5 pl-8 last:pb-0">
                      {!isLast && (
                        <span
                          className={`absolute bottom-0 left-[9px] top-5 w-[2px] rounded-full ${
                            step.status === "done"
                              ? "bg-gradient-to-b from-emerald-400/50 to-violet-500/30"
                              : "bg-gradient-to-b from-violet-400/60 to-violet-500/15"
                          } ${nextActive || step.status === "active" ? "chain-line-active" : ""}`}
                        />
                      )}
                      <span
                        className={`absolute left-0 top-0.5 flex h-5 w-5 items-center justify-center rounded-full ${dotClasses(step.status, step.kind)}`}
                      >
                        <NodeIcon step={step} />
                      </span>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`truncate text-[12px] font-medium ${step.title.startsWith("website_") ? "font-mono text-[11.5px] text-emerald-100" : "text-slate-100"}`}>
                            {step.title}
                          </span>
                          {latency && (
                            <span
                              className={`ml-auto flex-none rounded-full px-1.5 py-0.5 font-mono text-[9.5px] font-semibold ${
                                step.kind === "tool" || step.kind === "gate"
                                  ? "bg-emerald-500/12 text-emerald-300"
                                  : "bg-violet-500/12 text-violet-200"
                              }`}
                            >
                              ({latency})
                            </span>
                          )}
                        </div>

                        {(step.badge || step.model) && (
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            {step.badge && (
                              <span className={`rounded border px-1.5 py-[1px] text-[9px] font-semibold tracking-wide ${badgeStyle(step)}`}>
                                {step.badge}
                              </span>
                            )}
                            {step.model && (
                              <span className="max-w-full truncate rounded bg-violet-500/12 px-1.5 py-[1px] font-mono text-[9.5px] text-violet-200">
                                {step.model}
                              </span>
                            )}
                          </div>
                        )}

                        {step.subtitle && (
                          <p className="mt-1 break-words text-[11px] leading-4 text-slate-400">{step.subtitle}</p>
                        )}

                        {step.quoteId && (
                          <div
                            className="mt-1.5 break-all rounded-md border border-emerald-400/20 bg-emerald-500/[0.08] px-2 py-1 font-mono text-[10px] leading-4 text-emerald-200"
                            title={step.quoteId}
                          >
                            quote_id: {step.quoteId}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          <div className="border-t border-white/[0.07] bg-black/20">
            <button
              type="button"
              onClick={() => setRawOpen((v) => !v)}
              className="flex w-full items-center justify-between px-3.5 py-2 text-[10px] text-slate-400 transition hover:text-slate-200"
              aria-expanded={rawOpen}
            >
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Terminal className="h-3 w-3" /> Raw trace
                <span className="text-slate-500">({logs.length})</span>
              </span>
              {rawOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            </button>
            {rawOpen && (
              <div className="max-h-32 overflow-y-auto border-t border-white/[0.05] bg-black/35 px-3 py-2 font-mono text-[9.5px] leading-4">
                {logs.slice(-60).map((entry) => (
                  <div key={entry.id} className="break-words py-0.5">
                    <span className="text-slate-600">{entry.time} </span>
                    <span className={LOG_TAG_CLASS[entry.kind] || "text-slate-400"}>
                      [{entry.kind.toUpperCase()}]
                    </span>{" "}
                    <span className="text-slate-300">{entry.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  );
}

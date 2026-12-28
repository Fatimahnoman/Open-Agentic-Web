"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import ServicesGrid from "@/components/ServicesGrid";
import AgentChat from "@/components/AgentChat";
import ActivityLog, { type LogEntry, type LogKind } from "@/components/ActivityLog";
import SettingsModal, { type AiSettings, useAiSettings } from "@/components/SettingsModal";
import ConfirmModal, { type RuntimeActionItem } from "@/components/ConfirmModal";
import { Shield, Lock, Eye, CheckCircle2 } from "lucide-react";

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

let logCounter = 0;
function makeId() {
  logCounter += 1;
  return `log-${logCounter}`;
}

const initialLogs: LogEntry[] = [
  { id: "init-1", kind: "system", message: "Starting agent-network runtime in browser (real LLM, no mock).", time: "00:00:00" },
  { id: "init-2", kind: "system", message: "Safety policy active: submit_quote_request requires explicit human confirmation.", time: "00:00:00" },
];

export default function Home() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settings: AiSettings = useAiSettings();
  const [confirmItems, setConfirmItems] = useState<RuntimeActionItem[] | null>(null);
  const confirmItemsRef = useRef<RuntimeActionItem[] | null>(null);
  const confirmResolverRef = useRef<((confirmed: boolean) => void) | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>(initialLogs);

  const pushLog = useCallback((kind: LogKind, message: string) => {
    setLogs((prev) => [...prev, { id: makeId(), kind, message, time: nowTime() }].slice(-100));
  }, []);

  const handleOpenAgent = useCallback(() => {
    document.getElementById("workspace")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const requestConfirmation = useCallback(
    (items: RuntimeActionItem[]): Promise<boolean> => {
      confirmResolverRef.current?.(false);
      confirmItemsRef.current = items;
      const names = items.map((item) => item.action).join(", ");
      pushLog("pending", `Confirmation dialog opened for ${names}. Waiting for human decision…`);
      setConfirmItems(items);
      return new Promise<boolean>((resolve) => {
        confirmResolverRef.current = resolve;
      });
    },
    [pushLog],
  );

  const handleConfirmDecision = useCallback(
    (confirmed: boolean) => {
      const resolve = confirmResolverRef.current;
      const current = confirmItemsRef.current;
      confirmResolverRef.current = null;
      confirmItemsRef.current = null;
      setConfirmItems(null);
      if (current) {
        const names = current.map((item) => item.action).join(", ");
        if (confirmed) {
          pushLog("write", `Human approved ${names} — executing browser action with Idempotency-Key…`);
        } else {
          pushLog("system", `Human declined ${names}. Action cancelled; nothing was sent to backend.`);
        }
      }
      resolve?.(confirmed);
    },
    [pushLog],
  );

  const resetConfirmation = useCallback(() => {
    const resolve = confirmResolverRef.current;
    confirmResolverRef.current = null;
    confirmItemsRef.current = null;
    setConfirmItems(null);
    resolve?.(false);
  }, []);

  useEffect(() => {
    return () => {
      confirmResolverRef.current?.(false);
      confirmResolverRef.current = null;
    };
  }, []);

  return (
    <div className="mesh-bg relative min-h-screen overflow-x-hidden text-slate-100">
      <div className="grid-noise pointer-events-none fixed inset-0 opacity-40" />
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_0%,rgba(34,211,238,0.10),transparent_70%)]" />

      <Navbar onOpenSettings={() => setSettingsOpen(true)} />

      <main className="relative">
        <Hero onOpenAgent={handleOpenAgent} onOpenSettings={() => setSettingsOpen(true)} />

        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        </div>

        <ServicesGrid />

        <section id="workspace" className="relative px-4 py-16 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="font-mono text-xs uppercase tracking-[0.28em] text-violet-300/90">
                  Agent Workspace
                </p>
                <h2 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  Talk to the agent.{" "}
                  <span className="text-cyan-300">See every step.</span>
                </h2>
                <p className="mt-4 text-base leading-7 text-slate-400">
                  Powered by the real browser agent-network runtime and FastAPI backend. The agent reads live
                  services and drafts quotes; only your confirmation submits them to SQLite.
                </p>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-cyan-400" /> Read
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-violet-400" /> Write
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" /> Confirmed
                </div>
              </div>
            </div>

            <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
              <AgentChat
                settings={settings}
                onOpenSettings={() => setSettingsOpen(true)}
                onLog={pushLog}
                onActionConfirm={requestConfirmation}
                onResetConfirmation={resetConfirmation}
              />
              <ActivityLog entries={logs} />
            </div>
          </div>
        </section>

        <section id="trust" className="relative px-4 pb-20 sm:px-6 sm:pb-28">
          <div className="mx-auto max-w-7xl">
            <div className="glass-panel rounded-3xl p-6 sm:p-8">
              <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.28em] text-emerald-300/90">Trust &amp; Safety</p>
                  <h2 className="mt-4 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                    Agent power, with human control.
                  </h2>
                  <p className="mt-3 text-sm leading-7 text-slate-400">
                    SFlyra Labs demonstrates an agent-ready UX pattern: transparent reads, explicit writes, and a hard confirmation gate for irreversible actions.
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TrustItem
                    icon={Eye}
                    title="Transparent reads"
                    text="The agent exposes what it reads from the site catalog before answering."
                    tone="cyan"
                  />
                  <TrustItem
                    icon={Lock}
                    title="BYOK, local-only"
                    text="Your API key stays in browser storage and goes only to your chosen AI provider."
                    tone="violet"
                  />
                  <TrustItem
                    icon={Shield}
                    title="Gated writes"
                    text="Irreversible actions like submitting a quote request require review."
                    tone="violet"
                  />
                  <TrustItem
                    icon={CheckCircle2}
                    title="Explicit confirmation"
                    text="A clear modal shows the exact action payload before anything is submitted."
                    tone="emerald"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative border-t border-white/10 px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/20 to-violet-500/20 ring-1 ring-white/10">
              <span className="text-sm font-semibold text-cyan-200">S</span>
            </div>
            <div>
              <div className="text-sm font-medium text-white">SFlyra Labs</div>
              <div className="text-[11px] text-slate-500">Open Agentic Web Challenge build</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Agent-ready interface
            </span>
            <span>Human-confirmed actions</span>
            <span className="text-slate-500">© 2026 SFlyra Labs</span>
          </div>
        </div>
      </footer>

      {settingsOpen && (
        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          settings={settings}
          onSave={(s) => {
            pushLog(
              "system",
              `AI settings saved (provider: ${s.provider}, model: ${s.model}). ${
                s.apiKey ? "Reconnecting runtime with browser BYOK key…" : "No key set — runtime will ask for BYOK."
              }`,
            );
          }}
        />
      )}

      <ConfirmModal
        open={confirmItems !== null}
        items={confirmItems}
        onDecision={handleConfirmDecision}
      />
    </div>
  );
}

function TrustItem({
  icon: Icon,
  title,
  text,
  tone,
}: {
  icon: typeof Shield;
  title: string;
  text: string;
  tone: "cyan" | "violet" | "emerald";
}) {
  const toneMap = {
    cyan: "bg-cyan-400/10 text-cyan-300 ring-cyan-400/20",
    violet: "bg-violet-500/10 text-violet-300 ring-violet-400/20",
    emerald: "bg-emerald-400/10 text-emerald-300 ring-emerald-400/20",
  } as const;
  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${toneMap[tone]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-white">{title}</h3>
      <p className="mt-1.5 text-sm leading-6 text-slate-400">{text}</p>
    </div>
  );
}

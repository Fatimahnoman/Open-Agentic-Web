"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  CheckCircle2,
  Eye,
  KeyRound,
  Loader2,
  Lock,
  MessageSquare,
  Send,
  Shield,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import ServicesGrid from "@/components/ServicesGrid";
import AgentChat, { type AgentChatHandle } from "@/components/AgentChat";
import ConstellationCanvas from "@/components/ConstellationCanvas";
import AgentReasoningChain from "@/components/AgentReasoningChain";
import { type LogEntry, type LogKind } from "@/components/ActivityLog";
import SettingsModal, { type AiSettings, useAiSettings } from "@/components/SettingsModal";
import ConfirmModal, { type RuntimeActionItem } from "@/components/ConfirmModal";
import { useServicesCatalog } from "@/lib/use-services-catalog";
import {
  initialChainState,
  reduceChainState,
  toolTargetNodeIds,
  type AgentChainEvent,
  type BeamState,
  type ChainState,
  type MascotState,
  type RuntimeStatusInfo,
  type ToolBadgeState,
} from "@/lib/agent-chain";
import type { BackendService } from "@/lib/api";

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
  const settings: AiSettings = useAiSettings();
  const { services, status: catalogStatus } = useServicesCatalog();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [floatingText, setFloatingText] = useState("");
  const [floatingHint, setFloatingHint] = useState("");

  const [confirmItems, setConfirmItems] = useState<RuntimeActionItem[] | null>(null);
  const confirmItemsRef = useRef<RuntimeActionItem[] | null>(null);
  const confirmResolverRef = useRef<((confirmed: boolean) => void) | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>(initialLogs);

  const [chainState, setChainState] = useState<ChainState>(initialChainState);
  const [mascot, setMascot] = useState<MascotState>({
    mood: "fetching",
    message: "I'm fetching SFlyra's capabilities across the constellation… Hold tight!",
  });
  const [beams, setBeams] = useState<BeamState[]>([]);
  const [toolBadge, setToolBadge] = useState<ToolBadgeState | null>(null);
  const [runtimeStatus, setRuntimeStatus] = useState<RuntimeStatusInfo>({
    phase: "booting",
    hasKey: false,
    turnActive: false,
    model: settings.model,
  });

  const chatRef = useRef<AgentChatHandle | null>(null);
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  const schedule = useCallback((fn: () => void, delay: number) => {
    const timer = setTimeout(() => {
      timersRef.current.delete(timer);
      fn();
    }, delay);
    timersRef.current.add(timer);
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  // Switch initial fetching mascot message to idle once /api/services resolves.
  const initialCatalogDoneRef = useRef(false);
  useEffect(() => {
    if (catalogStatus === "loading" || initialCatalogDoneRef.current) return;
    initialCatalogDoneRef.current = true;
    setMascot((prev) =>
      prev.mood === "fetching" && prev.message.includes("fetching SFlyra")
        ? { mood: "idle", message: "Ask me anything about our services or request a quote!" }
        : prev,
    );
  }, [catalogStatus]);

  // Auto-dismiss floating hint after a few seconds.
  useEffect(() => {
    if (!floatingHint) return;
    const t = setTimeout(() => setFloatingHint(""), 6500);
    return () => clearTimeout(t);
  }, [floatingHint]);

  const pushLog = useCallback((kind: LogKind, message: string) => {
    setLogs((prev) => [...prev, { id: makeId(), kind, message, time: nowTime() }].slice(-120));
  }, []);

  const handleChainEvent = useCallback(
    (event: AgentChainEvent) => {
      setChainState((prev) => reduceChainState(prev, event));

      switch (event.type) {
        case "reset":
          setBeams([]);
          setToolBadge(null);
          setLogs([]);
          setMascot({
            mood: "idle",
            message: "Fresh constellation session! Ask me anything about our services or request a quote!",
          });
          break;

        case "user_prompt":
          setDrawerOpen(true);
          setFloatingHint("");
          setMascot({
            mood: "thinking",
            message: "Prompt received — scanning SFlyra capabilities across the constellation…",
          });
          break;

        case "llm_start":
          setMascot((prev) =>
            prev.mood === "fetching" || prev.mood === "tool"
              ? prev
              : { mood: "thinking", message: `Reasoning with ${event.model} to craft the best answer…` },
          );
          break;

        case "llm_end":
          if (event.error) {
            setMascot({
              mood: "error",
              message: `Model call failed: ${event.error.slice(0, 90)} — check your API key & model in AI Settings.`,
            });
          }
          break;

        case "tool_start": {
          const id = event.spanId || event.callId || makeId();
          const targetIds = toolTargetNodeIds(event.tool, event.args, services);
          const tone: BeamState["tone"] = event.tool === "website_submit_quote_request" ? "amber" : "emerald";
          setBeams((prev) => [...prev.filter((b) => b.id !== id), { id, tool: event.tool, targetIds, tone, done: false }]);
          setToolBadge({ id, tool: event.tool, status: "running" });

          if (event.tool === "website_get_services") {
            setMascot({
              mood: "fetching",
              message: "I'm fetching SFlyra's capabilities across the constellation… Hold tight!",
            });
          } else if (event.tool === "website_get_service") {
            const sid = typeof event.args.service_id === "string" ? event.args.service_id : "service";
            setMascot({
              mood: "tool",
              message: `Beaming into ${sid} — reading live specs from FastAPI…`,
            });
          } else if (event.tool === "website_submit_quote_request") {
            setMascot({
              mood: "confirm",
              message: "Preparing your quote payload — human confirmation gate is next!",
            });
          } else {
            setMascot({ mood: "tool", message: `Running tool ${event.tool}…` });
          }
          break;
        }

        case "tool_end": {
          const id = event.spanId || event.callId || "";
          const nextTone: BeamState["tone"] =
            event.status === "error" ? "rose" : event.status === "cancelled" ? "amber" : "emerald";
          setBeams((prev) =>
            prev.map((b) =>
              b.id === id ? { ...b, done: true, durationMs: event.durationMs, tone: nextTone } : b,
            ),
          );
          if (id) {
            schedule(() => {
              setBeams((prev) => prev.filter((b) => !(b.id === id && b.done)));
            }, 3600);
          }
          setToolBadge({
            id: id || makeId(),
            tool: event.tool,
            status: event.status,
            durationMs: event.durationMs,
          });

          if (event.tool === "website_get_services") {
            setMascot(
              event.status === "error"
                ? { mood: "error", message: "FastAPI didn't respond — make sure uvicorn is running on port 8000!" }
                : { mood: "success", message: "Live catalog synced from FastAPI! Synthesizing recommendations…" },
            );
          } else if (event.tool === "website_get_service") {
            setMascot(
              event.status === "error"
                ? { mood: "error", message: "Couldn't read that service right now — check FastAPI connection." }
                : { mood: "success", message: "Got live service details — composing answer for you…" },
            );
          } else if (event.tool === "website_submit_quote_request") {
            if (event.status === "cancelled") {
              setMascot({ mood: "cancelled", message: "Cancelled cleanly — zero data was sent to FastAPI. 🛡️" });
            } else if (event.status === "ok" && event.quoteId) {
              setMascot({
                mood: "success",
                message: `Quote confirmed & saved in SQLite! quote_id: ${event.quoteId}`,
              });
            } else {
              setMascot({
                mood: "error",
                message: `Quote wasn't saved: ${(event.reason || "backend rejected the request").slice(0, 90)}`,
              });
            }
          }
          break;
        }

        case "confirm_request":
          setMascot({
            mood: "confirm",
            message: "Human confirmation gate open! Review the modal — nothing submits without your approval.",
          });
          break;

        case "confirm_decision":
          if (!event.confirmed) {
            setMascot({ mood: "cancelled", message: "You cancelled — nothing was sent to the backend." });
          } else {
            setMascot({
              mood: "tool",
              message: "Approved! Sending to FastAPI with Idempotency-Key protection…",
            });
          }
          break;

        case "turn_end":
          if (event.error) {
            setMascot({
              mood: "error",
              message: `Turn stopped: ${event.error.slice(0, 90)} — check AI Settings and retry.`,
            });
          } else {
            setMascot((prev) =>
              prev.mood === "success" || prev.mood === "cancelled"
                ? prev
                : { mood: "idle", message: "Reply ready in chat! Ask me anything about our services or request a quote!" },
            );
          }
          break;
      }
    },
    [schedule, services],
  );

  const handleChainEventRef = useRef(handleChainEvent);
  useEffect(() => {
    handleChainEventRef.current = handleChainEvent;
  }, [handleChainEvent]);

  const handleOpenAgent = useCallback(() => {
    setDrawerOpen(true);
    setTimeout(() => chatRef.current?.focusInput(), 120);
  }, []);

  const requestConfirmation = useCallback(
    (items: RuntimeActionItem[]): Promise<boolean> => {
      confirmResolverRef.current?.(false);
      confirmItemsRef.current = items;
      const names = items.map((item) => item.action).join(", ");
      pushLog("pending", `Confirmation dialog opened for ${names}. Waiting for human decision…`);
      handleChainEventRef.current({ type: "confirm_request", action: names });
      setConfirmItems(items);
      setDrawerOpen(true);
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
      handleChainEventRef.current({ type: "confirm_decision", confirmed });
      resolve?.(confirmed);
    },
    [pushLog],
  );

  const resetConfirmation = useCallback(() => {
    const resolve = confirmResolverRef.current;
    const hadPending = Boolean(confirmResolverRef.current);
    confirmResolverRef.current = null;
    confirmItemsRef.current = null;
    setConfirmItems(null);
    if (hadPending) {
      handleChainEventRef.current({ type: "confirm_decision", confirmed: false });
    }
    resolve?.(false);
  }, []);

  useEffect(() => {
    return () => {
      confirmResolverRef.current?.(false);
      confirmResolverRef.current = null;
    };
  }, []);

  const submitPrompt = useCallback(
    (rawText: string, opts?: { clearFloating?: boolean }) => {
      const text = rawText.trim();
      if (!text) return;

      if (runtimeStatus.phase !== "ready") {
        setFloatingHint(
          runtimeStatus.phase === "error"
            ? "Runtime failed to start — open chat to retry boot."
            : "Agent runtime is booting up… give it a second and press Send again.",
        );
        setDrawerOpen(true);
        return;
      }

      const hasUsableKey = runtimeStatus.hasKey || Boolean(settings.apiKey.trim());
      if (!hasUsableKey) {
        setFloatingText(text);
        setFloatingHint("API key required for real AI replies — save your key in AI Settings, then press Send.");
        setMascot({
          mood: "nokey",
          message: "Connect your Otari or OpenRouter API key in AI Settings — it stays in your browser only!",
        });
        setSettingsOpen(true);
        return;
      }

      setFloatingHint("");
      const sent = chatRef.current?.sendPrompt(text) ?? false;
      setDrawerOpen(true);
      if (sent && opts?.clearFloating) {
        setFloatingText("");
      } else if (!sent) {
        setFloatingHint("Agent is finishing a turn — prompt kept here; press Send again shortly.");
      }
    },
    [runtimeStatus.phase, runtimeStatus.hasKey, settings.apiKey],
  );

  const handleAskAboutService = useCallback(
    (service: BackendService) => {
      submitPrompt(`Tell me more about ${service.name} (${service.id}) — starting price, timeline and what's included.`);
    },
    [submitPrompt],
  );

  const handleClearChain = useCallback(() => {
    setChainState((prev) => reduceChainState(prev, { type: "reset" }));
    setLogs([]);
  }, []);

  return (
    <div className="mesh-bg relative min-h-screen overflow-x-hidden text-slate-100">
      {/* Ambient cosmic background: constellation mesh lines + radial glows */}
      <div className="grid-noise pointer-events-none fixed inset-0 opacity-60" />
      <svg
        className="pointer-events-none fixed inset-0 h-full w-full opacity-25"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
        viewBox="0 0 1440 900"
      >
        <g stroke="rgba(167,139,250,0.22)" strokeWidth="1">
          <line x1="60" y1="140" x2="210" y2="90" />
          <line x1="210" y1="90" x2="320" y2="220" />
          <line x1="60" y1="140" x2="150" y2="290" />
          <line x1="150" y1="290" x2="320" y2="220" />
          <line x1="1160" y1="110" x2="1310" y2="170" />
          <line x1="1310" y1="170" x2="1370" y2="310" />
          <line x1="1160" y1="110" x2="1210" y2="260" />
          <line x1="1210" y1="260" x2="1370" y2="310" />
          <line x1="120" y1="640" x2="260" y2="760" />
          <line x1="260" y1="760" x2="410" y2="690" />
          <line x1="1080" y1="700" x2="1240" y2="790" />
          <line x1="1240" y1="790" x2="1380" y2="680" />
        </g>
        <g fill="rgba(196,181,253,0.55)">
          {[
            [60, 140],
            [210, 90],
            [320, 220],
            [150, 290],
            [1160, 110],
            [1310, 170],
            [1370, 310],
            [1210, 260],
            [120, 640],
            [260, 760],
            [410, 690],
            [1080, 700],
            [1240, 790],
            [1380, 680],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.4" />
          ))}
        </g>
      </svg>
      <div className="ambient-orb fixed -left-24 top-24 h-80 w-80 bg-[#7C3AED]/18" />
      <div className="ambient-orb fixed right-[-80px] top-[32%] h-80 w-80 bg-[#38BDF8]/10" />
      <div className="ambient-orb fixed bottom-[6%] left-[22%] h-72 w-72 bg-[#10B981]/10" />

      <Navbar
        onOpenSettings={() => setSettingsOpen(true)}
        runtimePhase={runtimeStatus.phase}
        hasKey={runtimeStatus.hasKey}
      />

      <main className="relative pt-28 sm:pt-32">
        {/* Hero + Orbital Constellation */}
        <section id="constellation" className="relative px-3 sm:px-6">
          <Hero onOpenAgent={handleOpenAgent} onOpenSettings={() => setSettingsOpen(true)} />
          <ConstellationCanvas
            services={services}
            catalogStatus={catalogStatus}
            mascot={mascot}
            beams={beams}
            toolBadge={toolBadge}
            onAskAgent={(prompt) => submitPrompt(prompt)}
            onOpenChat={handleOpenAgent}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        </section>

        {/* Agent Workspace + Live Services Catalog */}
        <section id="workspace" className="relative mx-auto max-w-7xl scroll-mt-24 px-4 pt-20 sm:px-6 sm:pt-24">
          <div className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-8">
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-violet-600/15 blur-3xl" />
            <div className="relative grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.28em] text-violet-300/90">Agent Workspace</p>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-4xl">
                  Talk to the universe.{" "}
                  <span className="bg-gradient-to-r from-violet-300 to-sky-300 bg-clip-text text-transparent">
                    Watch every tool fire.
                  </span>
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300/85">
                  Use the floating bar below to chat with SFlyra&apos;s in-browser AI agent. Live FastAPI reads and quote
                  writes trigger laser beams on the constellation, while the reasoning chain logs each step.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row lg:justify-end">
                <button
                  type="button"
                  onClick={handleOpenAgent}
                  className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
                >
                  <MessageSquare className="h-4 w-4" /> Open AI Chat
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="btn-secondary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-medium"
                >
                  {runtimeStatus.hasKey ? <ShieldCheck className="h-4 w-4 text-emerald-300" /> : <KeyRound className="h-4 w-4 text-violet-300" />}
                  {runtimeStatus.hasKey ? "BYOK Active · Settings" : "Connect API Key"}
                </button>
              </div>
            </div>

            <ServicesGrid
              services={services}
              status={catalogStatus}
              onAskAboutService={handleAskAboutService}
            />
          </div>
        </section>

        {/* Trust & Safety */}
        <section id="trust" className="relative scroll-mt-24 px-4 pb-24 pt-16 sm:px-6 sm:pb-32 sm:pt-20">
          <div className="mx-auto max-w-7xl">
            <div className="glass-panel rounded-3xl p-6 sm:p-8">
              <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.28em] text-emerald-300/90">Trust &amp; Safety</p>
                  <h2 className="mt-4 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                    Agent power, with human control.
                  </h2>
                  <p className="mt-3 text-sm leading-7 text-slate-400">
                    SFlyra Labs builds agent-ready UX with transparent reads, local-only keys and a hard human
                    confirmation gate before any irreversible action touches FastAPI or SQLite.
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TrustItem
                    icon={Eye}
                    title="Transparent reads & trace"
                    text="Every LLM call, tool call and latency appears in the live reasoning chain."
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
                    text="Quote submissions pause in-browser until you approve the exact payload."
                    tone="violet"
                  />
                  <TrustItem
                    icon={CheckCircle2}
                    title="Idempotent FastAPI writes"
                    text="Confirmed quotes carry an Idempotency-Key and persist to SQLite safely."
                    tone="emerald"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative border-t border-violet-400/10 px-4 pb-32 pt-8 sm:px-6 sm:pb-28">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/30 to-sky-400/20 ring-1 ring-violet-400/20">
              <Sparkles className="h-4 w-4 text-violet-200" />
            </div>
            <div>
              <div className="text-sm font-medium text-white">SFlyra Labs</div>
              <div className="text-[11px] text-slate-500">Agent Universe · Open Agentic Web Challenge</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Agent-network runtime
            </span>
            <span>Human-confirmed quotes</span>
            <span className="text-slate-500">© 2026 SFlyra Labs</span>
          </div>
        </div>
      </footer>

      {/* Compact Live Agent Reasoning Chain (bottom-right) */}
      <AgentReasoningChain
        steps={chainState.steps}
        turnActive={chainState.turnActive}
        logs={logs}
        onClear={handleClearChain}
      />

      {/* Floating Chat Drawer — AgentChat is NEVER unmounted when closed (CSS visibility only) */}
      <div
        aria-hidden={!drawerOpen}
        data-testid="chat-drawer"
        data-open={drawerOpen ? "true" : "false"}
        className={`fixed bottom-[86px] left-1/2 z-[60] w-[calc(100vw-1.25rem)] max-w-2xl -translate-x-1/2 transition-all duration-300 ease-out sm:bottom-[92px] ${
          drawerOpen
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none invisible translate-y-8 opacity-0"
        }`}
      >
        <div className="h-[min(62vh,590px)] min-h-[340px]">
          <AgentChat
            ref={chatRef}
            settings={settings}
            onOpenSettings={() => setSettingsOpen(true)}
            onLog={pushLog}
            onActionConfirm={requestConfirmation}
            onResetConfirmation={resetConfirmation}
            onChainEvent={handleChainEvent}
            onRuntimeStatus={setRuntimeStatus}
            onClose={() => setDrawerOpen(false)}
          />
        </div>
      </div>

      {/* Bottom Floating Chat Bar */}
      <div className="fixed bottom-3 left-1/2 z-50 w-[calc(100vw-1.25rem)] max-w-2xl -translate-x-1/2 sm:bottom-4">
        {floatingHint && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-amber-400/30 bg-[#1a1335]/95 px-3.5 py-2 text-[11px] leading-4 text-amber-200 shadow-lg backdrop-blur-xl">
            <span>{floatingHint}</span>
            <button
              type="button"
              onClick={() => setFloatingHint("")}
              aria-label="Dismiss hint"
              className="rounded p-0.5 text-amber-200/80 hover:text-white"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitPrompt(floatingText, { clearFloating: true });
          }}
          className="cosmic-glass-strong flex items-center gap-2 rounded-2xl p-2 shadow-[0_20px_60px_-15px_rgba(124,58,237,0.6),0_0_30px_-12px_rgba(56,189,248,0.35)]"
        >
          <button
            type="button"
            onClick={() => {
              if (!drawerOpen) handleOpenAgent();
              else setDrawerOpen(false);
            }}
            aria-label={drawerOpen ? "Collapse AI chat" : "Expand AI chat"}
            aria-expanded={drawerOpen}
            title="Open / toggle SFlyra AI chat"
            className="relative flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-violet-500 to-sky-500 text-white shadow-[0_0_26px_-4px_rgba(124,58,237,0.95)] transition hover:brightness-110"
          >
            <Bot className="h-5 w-5" />
            <span
              className={`absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ${
                runtimeStatus.turnActive ? "bg-emerald-400 pulse-dot" : "bg-emerald-400/80"
              }`}
            />
          </button>

          <input
            value={floatingText}
            onChange={(e) => setFloatingText(e.target.value)}
            placeholder="Ask SFlyra's AI…"
            aria-label="Ask SFlyra's AI"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent px-2 py-2 text-[13.5px] text-white placeholder:text-slate-400 focus:outline-none sm:text-sm"
          />

          {runtimeStatus.turnActive && <Loader2 className="h-4 w-4 flex-none animate-spin text-violet-300" />}

          <button
            type="submit"
            disabled={!floatingText.trim() || runtimeStatus.turnActive}
            aria-label="Send message to SFlyra AI"
            className="btn-primary flex h-10 w-10 flex-none items-center justify-center rounded-xl disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:transform-none"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>

      {settingsOpen && (
        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          settings={settings}
          onSave={(s) => {
            setFloatingHint("");
            pushLog(
              "system",
              `AI settings saved (provider: ${s.provider}, model: ${s.model}). ${
                s.apiKey ? "Reconnecting runtime with browser BYOK key…" : "No key set — runtime will ask for BYOK."
              }`,
            );
            if (s.apiKey && floatingText.trim()) {
              setMascot({ mood: "idle", message: "Key connected! Press Send in the bottom bar to launch your prompt." });
            }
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
    cyan: "bg-sky-400/10 text-sky-300 ring-sky-400/20",
    violet: "bg-violet-500/10 text-violet-300 ring-violet-400/20",
    emerald: "bg-emerald-400/10 text-emerald-300 ring-emerald-400/20",
  } as const;
  return (
    <div className="rounded-2xl border border-violet-400/10 bg-black/20 p-4">
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${toneMap[tone]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-white">{title}</h3>
      <p className="mt-1.5 text-sm leading-6 text-slate-400">{text}</p>
    </div>
  );
}

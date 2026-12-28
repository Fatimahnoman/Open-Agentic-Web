"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Bot, KeyRound, Loader2, RotateCcw, Send, ShieldCheck } from "lucide-react";
import {
  defaultSettings,
  saveSettings,
  type AiSettings,
} from "./SettingsModal";
import type { LogKind } from "./ActivityLog";
import type { RuntimeActionItem } from "./ConfirmModal";
import { API_BASE, routerForProvider } from "@/lib/api";

type ByokTabSetup = {
  key: string;
  router: string;
  model: string;
};

type ByokModule = {
  loadTabByokSetup: (savedProfile?: unknown) => ByokTabSetup;
  getSelectedByokProfile: () => unknown;
  saveTabByokSetup: (setup: ByokTabSetup | null) => void;
  upsertByokProfile: (
    profile: { name?: string; key: string; router: string; model: string },
    opts?: { select?: boolean },
  ) => { profile: unknown };
};

type TraceEvent = {
  phase?: string;
  kind?: string;
  status?: string;
  network?: string;
  frontMan?: string;
  count?: number;
  model?: string;
  respModel?: string;
  routerHost?: string;
  tool?: string;
  args?: Record<string, unknown>;
  toolCalls?: string[];
  resultPreview?: string;
  durationMs?: number;
  error?: string;
  receipts?: Array<{ action?: string; status?: string; result?: Record<string, unknown> }>;
};

type TraceBus = {
  addEventListener: (type: string, listener: (ev: Event) => void) => void;
  removeEventListener: (type: string, listener: (ev: Event) => void) => void;
};

type Engine = {
  byokKey?: string;
  onActionConfirm: ((items: RuntimeActionItem[]) => Promise<boolean>) | null;
  actions?: {
    onChange?: (() => void) | null;
    hostForms?: { dispose?: () => void } | null;
  };
  sandbox?: { worker?: { terminate?: () => void } | null } | null;
};

type RuntimeIndexModule = {
  boot: (
    root: HTMLElement,
    opts: { originUrl: string; sandboxWorkerUrl?: string },
  ) => Promise<{ engine: Engine; trace: TraceBus }>;
};

type Props = {
  settings: AiSettings;
  onOpenSettings: () => void;
  onLog: (kind: LogKind, message: string) => void;
  onActionConfirm: (items: RuntimeActionItem[]) => Promise<boolean>;
  onResetConfirmation: () => void;
};

const quickPrompts = [
  "What services do you offer?",
  "Which service fits an MVP?",
  "I want to request a quote.",
];

// Native browser import(), hidden from bundlers so /runtime/*.js files in public/
// load directly as browser ES modules (preserving import.meta.url and relative imports).
const nativeImport = new Function("specifier", "return import(specifier)") as (
  specifier: string,
) => Promise<unknown>;

let runtimeModulesPromise: Promise<[RuntimeIndexModule, ByokModule]> | null = null;
function loadRuntimeModules() {
  if (!runtimeModulesPromise) {
    runtimeModulesPromise = Promise.all([
      nativeImport("/runtime/index.js") as Promise<RuntimeIndexModule>,
      nativeImport("/runtime/byok.js") as Promise<ByokModule>,
    ]);
  }
  return runtimeModulesPromise;
}

function toByokSetup(settings: AiSettings): ByokTabSetup {
  const key = settings.apiKey.trim();
  // Always keep router/model non-empty so saveTabByokSetup writes the "tab setup applied"
  // marker (nsweb-byok-router). Otherwise loadTabByokSetup() falls back to a saved profile.
  return {
    key,
    router: routerForProvider(settings.provider),
    model: settings.model.trim() || defaultSettings.model,
  };
}

function setupSignature(setup: ByokTabSetup): string {
  return `${setup.key}|${setup.router.replace(/\/+$/, "")}|${setup.model}`;
}

function providerFromRouter(router: string): "otari" | "openrouter" {
  return router.toLowerCase().includes("openrouter") ? "openrouter" : "otari";
}

function formatDuration(ms?: number) {
  if (typeof ms !== "number" || !Number.isFinite(ms)) return "";
  return ` (${Math.round(ms)} ms)`;
}

export default function AgentChat({
  settings,
  onOpenSettings,
  onLog,
  onActionConfirm,
  onResetConfirmation,
}: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<"booting" | "ready" | "error">("booting");
  const [bootError, setBootError] = useState("");
  const [hasKey, setHasKey] = useState(false);
  const [turnActive, setTurnActive] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const modeRef = useRef<"auto" | "modal">("auto");
  const settingsRef = useRef<AiSettings>(settings);
  const prevSettingsRef = useRef<AiSettings>(settings);
  const lastBootedSignatureRef = useRef<string | null>(null);

  const onLogRef = useRef(onLog);
  const onActionConfirmRef = useRef(onActionConfirm);
  const onResetConfirmationRef = useRef(onResetConfirmation);

  useEffect(() => {
    settingsRef.current = settings;
    onLogRef.current = onLog;
    onActionConfirmRef.current = onActionConfirm;
    onResetConfirmationRef.current = onResetConfirmation;
  }, [settings, onLog, onActionConfirm, onResetConfirmation]);

  // When SettingsModal saves settings, remount runtime with the new BYOK setup.
  // Ignore changes that merely mirror what the runtime is already using.
  useEffect(() => {
    if (prevSettingsRef.current === settings) return;
    prevSettingsRef.current = settings;
    if (setupSignature(toByokSetup(settings)) === lastBootedSignatureRef.current) return;
    modeRef.current = "modal";
    setReloadNonce((n) => n + 1);
  }, [settings]);

  // Mount / remount the real agent-network runtime.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let engineRef: Engine | null = null;
    let traceCleanup: (() => void) | null = null;
    const existingStyles = new Set(Array.from(document.head.querySelectorAll("style")));

    // Clear host synchronously before async imports so StrictMode double-effects never overlap.
    host.replaceChildren();
    setPhase("booting");
    setBootError("");

    async function start() {
      const target = host;
      if (!target) return;
      const [{ boot }, byok] = await loadRuntimeModules();
      if (cancelled) return;

      const currentSettings = settingsRef.current;
      const tabSetup = byok.loadTabByokSetup(byok.getSelectedByokProfile());
      let activeSetup: ByokTabSetup;

      // Apply BYOK setup for this tab; boot() reads it via loadTabByokSetup().
      // Keys stay in browser storage, never in URLs or committed files.
      if (modeRef.current === "modal") {
        activeSetup = toByokSetup(currentSettings);
        if (activeSetup.key) {
          byok.upsertByokProfile(
            {
              name: currentSettings.provider === "openrouter" ? "OpenRouter" : "Otari",
              key: activeSetup.key,
              router: activeSetup.router,
              model: activeSetup.model,
            },
            { select: true },
          );
        }
        byok.saveTabByokSetup(activeSetup);
      } else if (tabSetup.key && tabSetup.key !== "demo") {
        // Keep an already-applied runtime tab setup (runtime settings panel or OAuth Connect).
        activeSetup = tabSetup;
        if (currentSettings.apiKey.trim() !== tabSetup.key) {
          saveSettings({
            provider: providerFromRouter(tabSetup.router),
            apiKey: tabSetup.key,
            model: tabSetup.model || defaultSettings.model,
          });
        }
      } else {
        activeSetup = {
          key: "",
          router: "https://api.otari.ai/api/v1",
          model: currentSettings.model.trim() || defaultSettings.model,
        };
        byok.saveTabByokSetup(activeSetup);
      }

      lastBootedSignatureRef.current = setupSignature(activeSetup);
      if (cancelled) return;

      // Composed layout: runtime fills chat + hidden agents slots inside our dark card.
      const chatSlot = document.createElement("div");
      chatSlot.dataset.nsSlot = "chat";
      const agentsSlot = document.createElement("div");
      agentsSlot.dataset.nsSlot = "agents";
      target.append(chatSlot, agentsSlot);

      const { engine, trace } = await boot(target, {
        originUrl: window.location.origin,
        sandboxWorkerUrl: "/runtime/sandbox-worker.js",
      });
      target.style.setProperty("--ns-primary", "#22d3ee");

      if (cancelled) {
        engine.sandbox?.worker?.terminate?.();
        return;
      }

      engineRef = engine;
      engine.onActionConfirm = (items) => onActionConfirmRef.current(items);

      // Keep the runtime's inline settings <details> collapsed by default so it never
      // squeezes the message list; our AI Settings modal handles Otari/OpenRouter keys,
      // and users can still expand it manually for custom routers/providers.
      const settingsDetails = target.querySelector<HTMLDetailsElement>("details.ns-settings");
      if (settingsDetails) settingsDetails.open = false;

      const onTrace = (event: Event) => {
        const ev = (event as CustomEvent<TraceEvent>).detail;
        if (!ev || ev.phase === "update") return;
        const log = onLogRef.current;

        if (ev.phase === "note" && ev.kind === "action_catalog") {
          log("system", `Website action catalog ready: ${ev.count ?? 0} actions registered from site-actions.js.`);
          return;
        }

        if (ev.phase === "note" && ev.kind === "action_receipts" && Array.isArray(ev.receipts)) {
          for (const r of ev.receipts) {
            if (r.action?.endsWith("#submit_quote_request")) {
              if (r.status === "succeeded" && r.result?.quote_id) {
                log("confirmed", `Quote request saved to database (quote_id: ${r.result.quote_id}).`);
              } else if (r.status !== "succeeded") {
                log("system", `Quote action receipt status: ${r.status || "unknown"}.`);
              }
            }
          }
          return;
        }

        if (ev.phase === "end" && ev.kind === "compile") {
          if (ev.status === "error") {
            log("error", `Network compile failed: ${ev.error || "unknown error"}`);
          } else {
            log("system", `Agent network '${ev.network}' compiled in browser (front agent: ${ev.frontMan}).`);
          }
          return;
        }

        if (ev.kind === "model_call") {
          if (ev.phase === "start") {
            log("system", `LLM call → ${ev.model} via ${ev.routerHost} (BYOK key stays in browser).`);
          } else if (ev.phase === "end") {
            if (ev.status === "error" || ev.error) {
              log("error", `LLM request failed: ${ev.error || "provider error"}`);
            } else if (ev.toolCalls?.length) {
              log("system", `Model ${ev.respModel || ev.model} chose tools: ${ev.toolCalls.join(", ")}.`);
            }
          }
          return;
        }

        if (ev.kind !== "tool" || !ev.tool) return;
        const tool = ev.tool;
        const args = ev.args || {};

        if (tool === "website_get_services") {
          if (ev.phase === "start") {
            log("read", `website_get_services → GET ${API_BASE}/api/services`);
          } else if (ev.phase === "end") {
            if (ev.status === "error" || ev.error) {
              log("error", `website_get_services failed: ${ev.error || "request failed"}. Is uvicorn running on port 8000?`);
            } else {
              log("read", `Live service catalog fetched from FastAPI${formatDuration(ev.durationMs)}.`);
            }
          }
          return;
        }

        if (tool === "website_get_service") {
          const id = typeof args.service_id === "string" ? args.service_id : "";
          if (ev.phase === "start") {
            log("read", `website_get_service (${id || "?"}) → GET ${API_BASE}/api/services/${id}`);
          } else if (ev.phase === "end") {
            if (ev.status === "error" || ev.error) {
              log("error", `website_get_service failed: ${ev.error || "request failed"}`);
            } else if (ev.resultPreview && (ev.resultPreview.includes('"service":null') || ev.resultPreview.includes('"ok":false'))) {
              log("system", `No service found for id "${id}".`);
            } else {
              log("read", `Service details read for ${id}${formatDuration(ev.durationMs)}.`);
            }
          }
          return;
        }

        if (tool === "website_submit_quote_request") {
          if (ev.phase === "start") {
            log("pending", `website_submit_quote_request prepared (service: ${String(args.service_id || "?")}). Awaiting confirmation gate.`);
          } else if (ev.phase === "end") {
            const preview = ev.resultPreview || "";
            if (ev.status === "error" || ev.error) {
              log("error", `submit_quote_request failed: ${ev.error || "request failed"}`);
              return;
            }
            if (preview.includes('"status":"cancelled"') || /customer declined/i.test(preview)) {
              // Cancellation was already logged by the confirmation dialog handler.
              return;
            }
            const quoteId = preview.match(/"quote_id"\s*:\s*"([^"]+)"/)?.[1];
            const reason = preview.match(/"reason"\s*:\s*"((?:[^"\\]|\\.)*)"/)?.[1];
            if (quoteId) {
              log("confirmed", `Quote saved in SQLite database. quote_id=${quoteId}${formatDuration(ev.durationMs)}`);
            } else if (reason) {
              log("error", `Quote request not saved by backend: ${reason}`);
            } else {
              log("system", `submit_quote_request finished${formatDuration(ev.durationMs)}: ${preview.slice(0, 140)}`);
            }
          }
        }
      };

      trace.addEventListener("event", onTrace);
      traceCleanup = () => trace.removeEventListener("event", onTrace);

      // Reflect "agent is working…" state on our header chip.
      const inputBar = target.querySelector(".ns-inputbar");
      const syncTurnState = () => {
        setTurnActive(inputBar?.getAttribute("data-turn-active") === "true");
      };
      const observer = new MutationObserver(syncTurnState);
      observer.observe(target, { subtree: true, attributes: true, attributeFilter: ["data-turn-active"] });
      const prevObserverCleanup = traceCleanup;
      traceCleanup = () => {
        prevObserverCleanup();
        observer.disconnect();
      };
      syncTurnState();

      setHasKey(Boolean(engine.byokKey && engine.byokKey !== "demo"));
      setPhase("ready");
      onLogRef.current("system", "agent-network runtime booted. Ready for real AI messages.");
    }

    start().catch((error) => {
      if (cancelled) return;
      const message = error instanceof Error ? error.message : String(error);
      setBootError(message);
      setPhase("error");
      onLogRef.current("error", `Runtime failed to start: ${message}`);
    });

    return () => {
      cancelled = true;
      onResetConfirmationRef.current();
      traceCleanup?.();
      if (engineRef) {
        engineRef.onActionConfirm = async () => false;
        if (engineRef.actions) engineRef.actions.onChange = null;
        engineRef.actions?.hostForms?.dispose?.();
        engineRef.sandbox?.worker?.terminate?.();
      }
      host.replaceChildren();
      // Remove BASE_CSS <style> tags added by ui.js mountApp() during this mount.
      for (const style of Array.from(document.head.querySelectorAll("style"))) {
        if (!existingStyles.has(style) && style.textContent?.includes(".ns-composed-app")) {
          style.remove();
        }
      }
    };
  }, [reloadNonce]);

  const handleQuickPrompt = useCallback((prompt: string) => {
    const host = hostRef.current;
    if (!host) return;
    const input = host.querySelector<HTMLInputElement>("#ns-input");
    const sendBtn = host.querySelector<HTMLButtonElement>("#ns-send");
    if (input && sendBtn && !sendBtn.disabled) {
      input.value = prompt;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      sendBtn.click();
    }
  }, []);

  return (
    <div className="glass-panel-strong flex h-[680px] xl:h-[720px] flex-col overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-400/20">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">SFlyra Agent Runtime</h3>
            <p className="text-[11px] text-slate-400">agent-network · live LLM + website tools</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {phase === "booting" && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-1 text-[10px] text-cyan-200">
              <Loader2 className="h-3 w-3 animate-spin" /> Starting runtime
            </span>
          )}
          {phase === "ready" && turnActive && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-500/10 px-2.5 py-1 text-[10px] text-violet-200">
              <Loader2 className="h-3 w-3 animate-spin" /> Working…
            </span>
          )}
          {phase === "ready" && !turnActive && hasKey && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-[10px] text-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> BYOK key active
            </span>
          )}
          {phase === "ready" && !turnActive && !hasKey && (
            <button
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[10px] text-amber-200 transition hover:bg-amber-400/20"
            >
              <KeyRound className="h-3 w-3" /> Add API key to chat
            </button>
          )}
          <button
            onClick={onOpenSettings}
            className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-200 transition hover:bg-white/10"
          >
            AI Settings
          </button>
        </div>
      </div>

      {phase === "ready" && (
        <div className="flex flex-wrap items-center gap-2 border-b border-white/5 bg-black/20 px-4 py-2.5">
          <Send className="h-3 w-3 text-cyan-300/80" />
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              onClick={() => handleQuickPrompt(prompt)}
              disabled={turnActive}
              className="whitespace-nowrap rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {phase === "error" && (
        <div className="m-4 flex items-start gap-3 rounded-xl border border-rose-400/25 bg-rose-500/10 p-4 text-sm text-rose-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-none text-rose-300" />
          <div className="min-w-0 flex-1">
            <p className="font-medium">Could not start the browser agent runtime</p>
            <p className="mt-1 break-words font-mono text-xs text-rose-200/90">{bootError}</p>
            <button
              onClick={() => setReloadNonce((n) => n + 1)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-rose-400/20 px-3 py-1.5 text-xs font-medium text-rose-100 hover:bg-rose-400/30"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Retry boot
            </button>
          </div>
        </div>
      )}

      {/* Runtime mounts imperatively into this empty host (React keeps no children here). */}
      <div ref={hostRef} className="sflyra-agent-host min-h-0 flex-1" />

      <div className="flex items-center gap-2 border-t border-white/10 bg-black/25 px-4 py-2.5 text-[11px] text-slate-400">
        <ShieldCheck className="h-3.5 w-3.5 flex-none text-emerald-400" />
        <span>
          Irreversible writes pause for your confirmation. Prefer Google/Groq/custom keys? Use{" "}
          <span className="text-cyan-300">⚙ AI model settings</span> inside the chat.
        </span>
      </div>
    </div>
  );
}

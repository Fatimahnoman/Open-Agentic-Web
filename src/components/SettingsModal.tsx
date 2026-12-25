"use client";

import { useSyncExternalStore, useState } from "react";
import { KeyRound, Server, Shield, X } from "lucide-react";

export type AiSettings = {
  provider: "otari" | "openrouter";
  apiKey: string;
  model: string;
};

const STORAGE_KEY = "sflyra_ai_settings";

export const defaultSettings: AiSettings = {
  provider: "otari",
  apiKey: "",
  model: "alibaba/qwen3.8-flash",
};

export function loadSettings(): AiSettings {
  return readSnapshot();
}

let cachedRaw: string | null | undefined = undefined;
let cachedSettings: AiSettings = defaultSettings;
const listeners = new Set<() => void>();

function readSnapshot(): AiSettings {
  if (typeof window === "undefined") return defaultSettings;
  let raw: string | null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return defaultSettings;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSettings = raw ? parseSettings(raw) : defaultSettings;
  }
  return cachedSettings;
}

function parseSettings(raw: string): AiSettings {
  try {
    const parsed = JSON.parse(raw) as Partial<AiSettings>;
    return {
      provider: parsed.provider === "openrouter" ? "openrouter" : "otari",
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
      model:
        typeof parsed.model === "string" && parsed.model.trim()
          ? parsed.model
          : defaultSettings.model,
    };
  } catch {
    return defaultSettings;
  }
}

function subscribeSettings(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cachedRaw = undefined;
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

export function useAiSettings(): AiSettings {
  return useSyncExternalStore(subscribeSettings, readSnapshot, () => defaultSettings);
}

export function saveSettings(settings: AiSettings) {
  const normalized = { ...settings, model: settings.model.trim() || defaultSettings.model };
  const serialized = JSON.stringify(normalized);
  try {
    localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    cachedRaw = undefined;
  }
  cachedRaw = serialized;
  cachedSettings = normalized;
  listeners.forEach((l) => l());
}

type Props = {
  open: boolean;
  onClose: () => void;
  settings: AiSettings;
  onSave: (s: AiSettings) => void;
};

export default function SettingsModal({ open, onClose, settings, onSave }: Props) {
  const [draft, setDraft] = useState<AiSettings>(settings);
  const [saved, setSaved] = useState(false);

  if (!open) return null;

  const handleSave = () => {
    const next = { ...draft, model: draft.model.trim() || defaultSettings.model };
    saveSettings(next);
    onSave(next);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[#05070d]/70 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="AI Model Settings"
        className="modal-in glass-panel-strong relative z-10 w-full max-w-xl rounded-2xl p-6 sm:p-7"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent" />
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-cyan-300">
              <span className="text-lg">⚙</span>
              <p className="font-mono text-[11px] uppercase tracking-[0.24em]">BYOK Configuration</p>
            </div>
            <h2 className="mt-2 text-xl font-semibold text-white">AI Model Settings</h2>
            <p className="mt-1 text-sm text-slate-400">
              Your key is stored only in this browser&apos;s localStorage. Never sent to our servers.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-200">Provider</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setDraft((d) => ({ ...d, provider: "otari" }))}
                className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
                  draft.provider === "otari"
                    ? "border-cyan-400/40 bg-cyan-400/10 text-white shadow-[0_0_25px_-10px_rgba(34,211,238,0.7)]"
                    : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.06]"
                }`}
              >
                <Server className="h-4 w-4 text-cyan-300" />
                <div>
                  <div className="text-sm font-medium">Otari</div>
                  <div className="text-[11px] text-slate-400">Default gateway</div>
                </div>
              </button>
              <button
                onClick={() => setDraft((d) => ({ ...d, provider: "openrouter" }))}
                className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
                  draft.provider === "openrouter"
                    ? "border-violet-400/40 bg-violet-500/10 text-white shadow-[0_0_25px_-10px_rgba(139,92,246,0.7)]"
                    : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.06]"
                }`}
              >
                <SparkleIcon />
                <div>
                  <div className="text-sm font-medium">OpenRouter</div>
                  <div className="text-[11px] text-slate-400">Bring your key</div>
                </div>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="apiKey" className="mb-2 block text-sm font-medium text-slate-200">
              API key <span className="font-normal text-slate-500">(optional for demo)</span>
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="apiKey"
                type="password"
                value={draft.apiKey}
                onChange={(e) => setDraft((d) => ({ ...d, apiKey: e.target.value }))}
                placeholder={draft.provider === "openrouter" ? "sk-or-..." : "Enter your key"}
                className="input-glass w-full rounded-xl py-3 pl-10 pr-4 text-sm"
                autoComplete="off"
              />
            </div>
          </div>

          <div>
            <label htmlFor="model" className="mb-2 block text-sm font-medium text-slate-200">
              Model name
            </label>
            <input
              id="model"
              type="text"
              value={draft.model}
              onChange={(e) => setDraft((d) => ({ ...d, model: e.target.value }))}
              placeholder="alibaba/qwen3.8-flash"
              className="input-glass w-full rounded-xl px-4 py-3 text-sm font-mono"
            />
            <p className="mt-2 text-[11px] text-slate-500">
              Default: <span className="text-slate-300">alibaba/qwen3.8-flash</span>. Change if your provider uses a different model id.
            </p>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.05] p-3">
            <Shield className="mt-0.5 h-4 w-4 flex-none text-emerald-400" />
            <p className="text-xs leading-5 text-slate-300">
              <span className="text-emerald-300 font-medium">Local-only storage.</span> This demo saves settings in
              <code className="mx-1 rounded bg-white/5 px-1 py-0.5 text-[10px]">localStorage</code>
              under <code className="rounded bg-white/5 px-1 py-0.5 text-[10px]">{STORAGE_KEY}</code>. No keys are hardcoded.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-5">
          <p className={`text-sm text-emerald-300 transition ${saved ? "opacity-100" : "opacity-0"}`}>
            Settings saved locally.
          </p>
          <div className="flex items-center gap-3">
            <button onClick={onClose} className="btn-secondary rounded-xl px-4 py-2.5 text-sm font-medium">
              Close
            </button>
            <button onClick={handleSave} className="btn-primary rounded-xl px-5 py-2.5 text-sm font-semibold">
              Save settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SparkleIcon() {
  return (
    <svg className="h-4 w-4 text-violet-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m12 3 1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3Z" />
      <path d="M19 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1Z" />
    </svg>
  );
}

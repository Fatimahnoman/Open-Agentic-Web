"use client";

import { useState } from "react";
import { Loader2, Settings2, Sparkles } from "lucide-react";
import type { RuntimePhase } from "@/lib/agent-chain";

type NavbarProps = {
  onOpenSettings: () => void;
  runtimePhase?: RuntimePhase;
  hasKey?: boolean;
};

const links = [
  { label: "Agent Workspace", href: "#workspace" },
  { label: "Constellation", href: "#constellation" },
  { label: "Trust & Safety", href: "#trust" },
];

export default function Navbar({ onOpenSettings, runtimePhase = "booting", hasKey = false }: NavbarProps) {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="mx-auto max-w-7xl">
        <nav className="relative flex items-center justify-between rounded-2xl border border-violet-400/15 bg-[#0d0a22]/65 px-4 py-2.5 shadow-[0_12px_40px_-20px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:px-5">
          <div className="pointer-events-none absolute inset-x-12 -bottom-px h-px bg-gradient-to-r from-transparent via-violet-400/50 to-transparent" />

          <a href="#" className="group flex items-center gap-2.5">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600/30 via-indigo-500/20 to-sky-400/25 ring-1 ring-violet-300/25 shadow-[0_0_24px_-4px_rgba(124,58,237,0.75)]">
              <Sparkles className="h-4.5 w-4.5 text-violet-200" />
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400 pulse-dot" />
            </div>
            <div className="leading-none">
              <div className="text-[15px] font-semibold tracking-wide text-white">
                SFlyra <span className="bg-gradient-to-r from-violet-300 to-sky-300 bg-clip-text text-transparent">Labs</span>
              </div>
              <div className="mt-1 text-[9.5px] uppercase tracking-[0.22em] text-slate-400">
                Agent Universe
              </div>
            </div>
          </a>

          <div className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <a
                key={l.label}
                href={l.href}
                className="rounded-lg px-3.5 py-2 text-[13px] text-slate-300 transition hover:bg-violet-500/10 hover:text-white"
              >
                {l.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <div
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:flex ${
                runtimePhase === "ready"
                  ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-300"
                  : runtimePhase === "error"
                    ? "border-rose-400/25 bg-rose-500/10 text-rose-300"
                    : "border-sky-400/25 bg-sky-500/10 text-sky-200"
              }`}
              title={hasKey ? "Runtime ready · BYOK key active" : "Runtime ready · add API key for AI replies"}
            >
              {runtimePhase === "booting" ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    runtimePhase === "ready" ? "bg-emerald-400 pulse-dot" : runtimePhase === "error" ? "bg-rose-400" : "bg-sky-400"
                  }`}
                />
              )}
              <span>
                {runtimePhase === "ready" ? "Agent Ready" : runtimePhase === "error" ? "Agent Offline" : "Booting Agent"}
              </span>
            </div>

            <button
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/30 bg-violet-500/15 px-3 py-1.5 text-xs font-medium text-violet-100 shadow-[0_0_20px_-8px_rgba(124,58,237,0.8)] transition hover:border-sky-400/40 hover:bg-violet-500/25 hover:text-white sm:px-3.5 sm:py-2 sm:text-sm"
              aria-label="Open AI settings"
            >
              <Settings2 className="h-3.5 w-3.5 text-violet-200 sm:h-4 sm:w-4" />
              <span>AI Settings</span>
            </button>

            <button
              onClick={() => setOpen((v) => !v)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 md:hidden"
              aria-label="Toggle menu"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </nav>

        {open && (
          <div className="mt-2 rounded-2xl border border-violet-400/15 bg-[#0d0a22]/90 p-2.5 backdrop-blur-xl md:hidden">
            <div className="flex flex-col">
              {links.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-violet-500/10"
                >
                  {l.label}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

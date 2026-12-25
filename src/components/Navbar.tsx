"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";

type NavbarProps = {
  onOpenSettings: () => void;
};

const links = [
  { label: "Services", href: "#services" },
  { label: "Agent Workspace", href: "#workspace" },
  { label: "Trust & Safety", href: "#trust" },
];

export default function Navbar({ onOpenSettings }: NavbarProps) {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-4 pt-4 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <nav className="glass-panel-strong relative flex items-center justify-between rounded-2xl px-4 py-3 sm:px-6">
          <div className="absolute inset-x-10 -bottom-px h-px shimmer-line opacity-70" />
          <a href="#" className="group flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/20 to-violet-500/20 ring-1 ring-white/15 shadow-[0_0_25px_-5px_rgba(34,211,238,0.6)]">
              <Sparkles className="h-5 w-5 text-cyan-300" />
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 pulse-dot" />
            </div>
            <div className="leading-none">
              <div className="text-[15px] font-semibold tracking-wide text-white">
                SFlyra <span className="text-cyan-300">Labs</span>
              </div>
              <div className="mt-1 text-[10px] uppercase tracking-[0.24em] text-slate-400">
                Open Agentic Web
              </div>
            </div>
          </a>

          <div className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="rounded-lg px-4 py-2 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white"
              >
                {l.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-1.5 text-xs text-emerald-300 lg:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" />
              Agent-ready
            </div>
            <button
              onClick={onOpenSettings}
              className="btn-secondary inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium"
              aria-label="Open AI settings"
            >
              <span className="text-base leading-none">⚙</span>
              <span className="hidden sm:inline">AI Settings</span>
            </button>
            <button
              onClick={() => setOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 md:hidden"
              aria-label="Toggle menu"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </nav>
        {open && (
          <div className="glass-panel mt-2 rounded-2xl p-3 md:hidden">
            <div className="flex flex-col">
              {links.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm text-slate-200 hover:bg-white/5"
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

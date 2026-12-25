"use client";

import { ArrowRight, Bot, Cpu, ShieldCheck } from "lucide-react";

type HeroProps = {
  onOpenAgent: () => void;
  onOpenSettings: () => void;
};

export default function Hero({ onOpenAgent, onOpenSettings }: HeroProps) {
  return (
    <section className="relative overflow-hidden px-4 pb-10 pt-32 sm:px-6 sm:pt-36 lg:pb-20 lg:pt-40">
      <div className="ambient-orb -left-24 top-10 h-72 w-72 bg-violet-600/30" />
      <div className="ambient-orb right-0 top-20 h-80 w-80 bg-cyan-400/20" />
      <div className="ambient-orb bottom-0 left-1/3 h-72 w-72 bg-emerald-400/10" />

      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-8">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-4 py-1.5 text-xs font-medium tracking-wide text-cyan-200 shadow-[0_0_25px_-8px_rgba(34,211,238,0.7)]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" />
            Live agent interface · Human-confirmed actions
          </div>

          <p className="mt-6 font-mono text-xs uppercase tracking-[0.32em] text-violet-300/90">
            SFlyra Labs / Digital Engineering Studio
          </p>

          <h1 className="mt-4 max-w-2xl text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Build the web that{" "}
            <span className="bg-gradient-to-r from-cyan-300 via-cyan-200 to-violet-400 bg-clip-text text-transparent text-glow-cyan">
              agents can use.
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-7 text-slate-300/90 sm:text-lg">
            We craft premium web platforms, AI-powered experiences, and
            agent-ready interfaces. Explore our services, ask the in-browser
            agent, and submit a quote request only when <span className="text-white">you</span> confirm it.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              onClick={onOpenAgent}
              className="btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold"
            >
              <Bot className="h-4 w-4" />
              Talk to the Agent
              <ArrowRight className="h-4 w-4" />
            </button>
            <a
              href="#services"
              className="btn-secondary inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold"
            >
              Explore Services
            </a>
          </div>

          <div className="mt-10 flex flex-wrap gap-6 text-sm text-slate-400">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>Irreversible actions gated</span>
            </div>
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-cyan-300" />
              <span>BYOK model settings</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-4 w-4 rounded-full border border-violet-400/50 bg-violet-400/20" />
              <span>Built for Open Agentic Web</span>
            </div>
          </div>

          <button
            onClick={onOpenSettings}
            className="mt-6 text-left text-xs text-slate-500 underline decoration-slate-700 underline-offset-4 transition hover:text-cyan-300"
          >
            Configure your own AI key (stored locally) →
          </button>
        </div>

        <div className="perspective-1200 relative z-10 mx-auto w-full max-w-xl lg:max-w-none">
          <div className="float-slow preserve-3d relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-r from-cyan-500/20 via-violet-500/20 to-emerald-500/10 blur-2xl" />
            <div className="glass-panel-strong glow-violet relative overflow-hidden rounded-[1.75rem] p-5 sm:p-6">
              <div className="absolute inset-0 scanline opacity-40 pointer-events-none" />
              <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-cyan-400/15 blur-3xl" />
              <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-violet-500/20 blur-3xl" />

              <div className="relative flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/25 to-violet-500/25 ring-1 ring-white/15">
                    <Bot className="h-5 w-5 text-cyan-200" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">SFlyra Agent</div>
                    <div className="text-[11px] text-slate-400">Grounded on local site knowledge</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-[11px] text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" />
                  LIVE
                </div>
              </div>

              <div className="relative mt-5 space-y-4">
                <div className="max-w-[85%] rounded-2xl rounded-tl-md border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
                  Hi! I can help you explore SFlyra Labs services, pricing, and timelines. What are you building?
                </div>
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-md border border-cyan-400/20 bg-cyan-400/10 px-4 py-3 text-sm text-cyan-50">
                  I need an MVP for an AI-powered fintech dashboard. What&apos;s the timeline and starting price?
                </div>
                <div className="max-w-[90%] rounded-2xl rounded-tl-md border border-violet-400/20 bg-violet-500/10 px-4 py-3 text-sm text-slate-100">
                  <p className="text-violet-200">Recommended: <span className="font-semibold text-white">AI & Agentic Systems</span></p>
                  <p className="mt-2 text-slate-300">Starting at <span className="text-cyan-300 font-medium">$4,500</span> · Typical delivery <span className="text-cyan-300 font-medium">3–6 weeks</span>.</p>
                  <p className="mt-2 text-slate-400">I can prepare a quote request. I&apos;ll ask for your confirmation before submitting anything.</p>
                </div>
              </div>

              <div className="relative mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
                <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">Mode</div>
                  <div className="mt-1 text-sm font-medium text-cyan-200">READ → ACT</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">Safety</div>
                  <div className="mt-1 text-sm font-medium text-emerald-300">Confirmed</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">Latency</div>
                  <div className="mt-1 text-sm font-medium text-violet-200">&lt; 1.2s</div>
                </div>
              </div>
            </div>

            <div className="absolute -left-4 -bottom-5 hidden sm:block glass-panel rounded-2xl px-4 py-3 shadow-2xl" style={{ transform: "translateZ(40px)" }}>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/25">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-medium text-white">Human in the loop</div>
                  <div className="text-[11px] text-slate-400">No silent submissions</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

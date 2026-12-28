"use client";

import { Sparkles, ShieldCheck, Zap } from "lucide-react";

type HeroProps = {
  onOpenAgent?: () => void;
  onOpenSettings?: () => void;
};

export default function Hero({ onOpenAgent, onOpenSettings }: HeroProps) {
  return (
    <div className="mx-auto max-w-4xl text-center">
      <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/10 px-3.5 py-1 text-[11px] font-medium tracking-wide text-violet-200 shadow-[0_0_30px_-8px_rgba(124,58,237,0.7)] backdrop-blur-md">
        <Sparkles className="h-3 w-3 text-violet-300" />
        <span>SFlyra Labs · Live Agent-Network Constellation</span>
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" />
      </div>

      <h1 className="neon-heading mt-5 text-3xl font-extrabold uppercase tracking-tight sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
        EXPLORE SFLYRA AGENT UNIVERSE
      </h1>

      <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-slate-300/90 sm:text-base sm:leading-7">
        Every planet is a real SFlyra capability loaded from FastAPI. Hover or click to inspect pricing,
        or ask our in-browser AI agent — watch real tool calls fire lasers across the constellation.
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 text-[11px] text-slate-300">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/20 bg-sky-500/[0.07] px-2.5 py-1">
          <Zap className="h-3 w-3 text-sky-300" /> Live tool-call beams
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-500/[0.07] px-2.5 py-1">
          <ShieldCheck className="h-3 w-3 text-emerald-300" /> Human-confirmed quotes only
        </span>
        <button
          type="button"
          onClick={onOpenSettings}
          className="rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1 text-violet-200 transition hover:bg-violet-500/20 hover:text-white"
        >
          BYOK · Connect your AI key
        </button>
        {onOpenAgent && (
          <button
            type="button"
            onClick={onOpenAgent}
            className="rounded-full border border-sky-400/25 bg-sky-500/10 px-3 py-1 text-sky-200 transition hover:bg-sky-500/20 hover:text-white"
          >
            Open AI chat ↓
          </button>
        )}
      </div>
    </div>
  );
}

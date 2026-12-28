"use client";

import {
  Bot,
  Code2,
  Database,
  Palette,
  Rocket,
  Sparkles,
  Workflow,
  MessageSquare,
} from "lucide-react";
import type { BackendService } from "@/lib/api";
import { API_BASE } from "@/lib/api";
import type { CatalogStatus } from "@/lib/use-services-catalog";

const iconPool = [Palette, Code2, Bot, Workflow, Rocket, Sparkles];

type Props = {
  services: BackendService[];
  status: CatalogStatus;
  onAskAboutService?: (service: BackendService) => void;
};

function formatPrice(service: BackendService) {
  return `$${Number(service.starting_price).toLocaleString()}`;
}

export default function ServicesGrid({ services, status, onAskAboutService }: Props) {
  return (
    <div id="services" className="relative pt-6">
      <div className="mx-auto max-w-2xl text-center">
        <p className="font-mono text-xs uppercase tracking-[0.28em] text-violet-300/90">
          Live Service Catalog
        </p>
        <h3 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          Transparent pricing,{" "}
          <span className="bg-gradient-to-r from-violet-300 to-sky-300 bg-clip-text text-transparent">
            machine-readable.
          </span>
        </h3>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          The exact catalog the agent reads through <code className="font-mono text-sky-300">website_get_services</code>.
        </p>
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-violet-400/15 bg-white/[0.03] px-3 py-1.5 text-xs backdrop-blur-md">
          <Database className="h-3.5 w-3.5 text-slate-400" />
          {status === "live" ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" />
              Live from FastAPI · {API_BASE}/api/services
            </span>
          ) : status === "fallback" ? (
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Backend unreachable ({API_BASE}) — showing bundled catalog
            </span>
          ) : (
            <span className="text-slate-400">Connecting to backend catalog…</span>
          )}
        </div>
      </div>

      <div className="perspective-1200 mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {services.map((s, index) => {
          const Icon = iconPool[index % iconPool.length];
          const accent = index % 2 === 1 ? "violet" : "cyan";
          const accentClass = accent === "cyan" ? "tilt-card-cyan" : "";
          return (
            <article
              key={s.id}
              className={`tilt-card ${accentClass} glass-panel group relative flex flex-col overflow-hidden rounded-2xl p-6`}
            >
              <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-violet-500/10 blur-2xl transition group-hover:bg-sky-400/15" />
              <div className="relative flex items-start justify-between gap-4">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl ring-1 ring-white/10 ${
                    accent === "cyan"
                      ? "bg-sky-400/10 text-sky-300 shadow-[0_0_25px_-8px_rgba(56,189,248,0.8)]"
                      : "bg-violet-500/10 text-violet-300 shadow-[0_0_25px_-8px_rgba(124,58,237,0.8)]"
                  }`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-slate-300">
                  {s.timeline}
                </div>
              </div>

              <h4 className="relative mt-5 text-lg font-semibold text-white">{s.name}</h4>
              <p className="font-mono text-[11px] text-slate-500">{s.id}</p>
              <p className="relative mt-2 flex-1 text-sm leading-6 text-slate-400">{s.description}</p>

              <div className="relative mt-5 flex items-end justify-between gap-4">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">Starting at</div>
                  <div className="mt-1 text-xl font-semibold text-white">
                    <span className={accent === "cyan" ? "text-sky-300" : "text-violet-300"}>{formatPrice(s)}</span>
                    <span className="ml-1 text-sm font-normal text-slate-500">{s.currency || "USD"}</span>
                  </div>
                </div>
                {onAskAboutService && (
                  <button
                    type="button"
                    onClick={() => onAskAboutService(s)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/25 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-200 transition hover:border-sky-400/40 hover:bg-violet-500/20 hover:text-white"
                  >
                    <MessageSquare className="h-3.5 w-3.5" /> Ask AI
                  </button>
                )}
              </div>

              <div className="relative mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
                {(s.tags || []).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-white/10 bg-black/20 px-2.5 py-1 text-[11px] text-slate-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

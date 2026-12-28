"use client";

import { useEffect, useState } from "react";
import {
  Bot,
  Code2,
  Database,
  Palette,
  Rocket,
  Sparkles,
  Workflow,
} from "lucide-react";
import { API_BASE, fallbackServices, type BackendService } from "@/lib/api";

const iconPool = [Palette, Code2, Bot, Workflow, Rocket, Sparkles];

type LiveStatus = "loading" | "live" | "fallback";

function formatPrice(service: BackendService) {
  return `$${Number(service.starting_price).toLocaleString()}`;
}

export default function ServicesGrid() {
  const [services, setServices] = useState<BackendService[]>(fallbackServices);
  const [status, setStatus] = useState<LiveStatus>("loading");

  useEffect(() => {
    const controller = new AbortController();

    fetch(`${API_BASE}/api/services`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: { services?: BackendService[] }) => {
        const list = Array.isArray(data?.services) ? data.services : null;
        if (!list?.length) throw new Error("Empty services response");
        setServices(list);
        setStatus("live");
      })
      .catch((error) => {
        if (error?.name === "AbortError") return;
        setServices(fallbackServices);
        setStatus("fallback");
      });

    return () => controller.abort();
  }, []);

  return (
    <section id="services" className="relative px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs uppercase tracking-[0.28em] text-cyan-300/90">
            Services &amp; Pricing
          </p>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Built for humans.{" "}
            <span className="bg-gradient-to-r from-violet-300 to-cyan-300 bg-clip-text text-transparent">
              Ready for agents.
            </span>
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-400">
            Transparent starting prices and timelines. The agent can read this catalog
            to recommend the right fit — you always confirm before any action.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs">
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

        <div className="perspective-1200 mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {services.map((s, index) => {
            const Icon = iconPool[index % iconPool.length];
            const accent = index % 2 === 1 ? "violet" : "cyan";
            const accentClass = accent === "cyan" ? "tilt-card-cyan" : "";
            return (
              <article
                key={s.id}
                className={`tilt-card ${accentClass} glass-panel group relative overflow-hidden rounded-2xl p-6`}
              >
                <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-violet-500/10 blur-2xl transition group-hover:bg-cyan-400/15" />
                <div className="relative flex items-start justify-between gap-4">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ring-1 ring-white/10 ${
                      accent === "cyan"
                        ? "bg-cyan-400/10 text-cyan-300 shadow-[0_0_25px_-8px_rgba(34,211,238,0.8)]"
                        : "bg-violet-500/10 text-violet-300 shadow-[0_0_25px_-8px_rgba(139,92,246,0.8)]"
                    }`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-slate-300">
                    {s.timeline}
                  </div>
                </div>

                <h3 className="relative mt-5 text-lg font-semibold text-white">
                  {s.name}
                </h3>
                <p className="font-mono text-[11px] text-slate-500">{s.id}</p>
                <p className="relative mt-2 text-sm leading-6 text-slate-400">
                  {s.description}
                </p>

                <div className="relative mt-5 flex items-end justify-between gap-4">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-slate-500">
                      Starting at
                    </div>
                    <div className="mt-1 text-xl font-semibold text-white">
                      <span className={accent === "cyan" ? "text-cyan-300" : "text-violet-300"}>
                        {formatPrice(s)}
                      </span>
                      <span className="ml-1 text-sm font-normal text-slate-500">
                        {s.currency || "USD"}
                      </span>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">/project</div>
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
    </section>
  );
}

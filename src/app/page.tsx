"use client";

import { useEffect, useState } from "react";
import { Hexagon } from "lucide-react";
import { useServicesCatalog } from "@/lib/use-services-catalog";
import ServicesGrid from "@/components/ServicesGrid";
import ActivityStrip, { type ActivityEntry } from "@/components/ActivityStrip";

function timestamp() {
  return new Date().toLocaleTimeString([], { hour12: false });
}

function describeActivity(
  url: string,
  method: string,
): { kind: "read" | "write"; message: string } | null {
  let pathname = url;
  try {
    pathname = new URL(url, window.location.origin).pathname;
  } catch {
    return null;
  }

  if (method === "GET" && (pathname === "/api/services" || pathname.startsWith("/api/services/"))) {
    return { kind: "read", message: `GET ${pathname} · catalog read` };
  }
  if (method === "POST" && pathname === "/api/quotes") {
    return { kind: "write", message: "POST /api/quotes · gated quote submission" };
  }
  return null;
}

export default function Home() {
  const { services, status } = useServicesCatalog();
  const [activity, setActivity] = useState<ActivityEntry[]>([]);

  useEffect(() => {
    const originalFetch = window.fetch.bind(window);

    // Read-only observer for browser-initiated partner-agent API calls.
    // The original request is always forwarded untouched.
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const response = await originalFetch(input, init);
      try {
        const url = input instanceof Request ? input.url : input instanceof URL ? input.href : String(input);
        const method = (input instanceof Request ? input.method : (init?.method ?? "GET")).toUpperCase();
        const hit = describeActivity(url, method);
        if (hit) {
          setActivity((prev) =>
            [
              {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                time: timestamp(),
                ...hit,
              },
              ...prev,
            ].slice(0, 40),
          );
        }
      } catch {
        // Logging must never interfere with protocol requests.
      }
      return response;
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  return (
    <div className="mesh-bg flex min-h-screen flex-col text-[#e8edf5]">
      {/* Sleek header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#070714]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600/35 via-indigo-500/20 to-sky-400/25 text-violet-200 ring-1 ring-violet-300/25 shadow-[0_0_24px_-6px_rgba(124,58,237,0.75)]">
              <Hexagon className="h-5 w-5" />
            </span>
            <span className="text-base font-semibold tracking-tight text-white">
              SFlyra <span className="bg-gradient-to-r from-violet-300 to-sky-300 bg-clip-text text-transparent">Labs</span>
            </span>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-medium text-emerald-300 sm:text-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" />
            <span>Agent Provider Ready</span>
            <span className="text-emerald-400/50">•</span>
            <span className="text-emerald-200/80">3 actions exposed</span>
          </span>
        </div>
      </header>

      {/* Compact hero */}
      <section className="mx-auto max-w-3xl px-4 pb-10 pt-14 text-center sm:px-6 sm:pt-16">
        <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-violet-300/80">
          Agent-Ready Service Provider
        </p>
        <h1 className="neon-heading mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
          SFlyra Labs — Service Catalog &amp; Agent Provider
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-slate-400 sm:text-base">
          Exposes live services and gated quote submission for connected partner agents.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] text-slate-400">
          <span className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1">GET /api/services</span>
          <span className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1">POST /api/quotes</span>
          <span className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1">Idempotency-Key</span>
        </div>
      </section>

      {/* Service catalog */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 sm:px-6 lg:px-8">
        <ServicesGrid services={services} status={status} />
      </main>

      {/* Read-only incoming agent activity + minimal footer */}
      <div className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6 lg:px-8">
        <ActivityStrip entries={activity} onClear={() => setActivity([])} />
        <p className="mt-5 text-center font-mono text-[10px] text-slate-600">
          SFlyra Labs · Agent Provider Hub · human-confirmed quote writes
        </p>
      </div>
    </div>
  );
}

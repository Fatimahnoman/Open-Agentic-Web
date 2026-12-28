"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle, CheckCircle2, CircleDot, Eye, PenLine, Terminal } from "lucide-react";

export type LogKind = "read" | "write" | "pending" | "confirmed" | "system" | "error";

export type LogEntry = {
  id: string;
  kind: LogKind;
  message: string;
  time: string;
};

type Props = {
  entries: LogEntry[];
};

const kindMeta: Record<
  LogKind,
  { label: string; icon: typeof Eye; className: string; badge: string }
> = {
  read: {
    label: "READ",
    icon: Eye,
    className: "text-cyan-300",
    badge: "border-cyan-400/25 bg-cyan-400/10 text-cyan-200",
  },
  write: {
    label: "WRITE",
    icon: PenLine,
    className: "text-violet-300",
    badge: "border-violet-400/25 bg-violet-500/10 text-violet-200",
  },
  pending: {
    label: "PENDING",
    icon: CircleDot,
    className: "text-amber-300",
    badge: "border-amber-400/25 bg-amber-400/10 text-amber-200",
  },
  confirmed: {
    label: "CONFIRMED",
    icon: CheckCircle2,
    className: "text-emerald-300",
    badge: "border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
  },
  system: {
    label: "SYSTEM",
    icon: Terminal,
    className: "text-slate-300",
    badge: "border-white/15 bg-white/5 text-slate-200",
  },
  error: {
    label: "ERROR",
    icon: AlertTriangle,
    className: "text-rose-300",
    badge: "border-rose-400/25 bg-rose-500/10 text-rose-200",
  },
};

export default function ActivityLog({ entries }: Props) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [entries]);

  return (
    <div className="glass-panel-strong flex h-[560px] flex-col overflow-hidden rounded-2xl xl:h-[720px]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/10 text-violet-300 ring-1 ring-violet-400/20">
            <Terminal className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Live Agent Activity</h3>
            <p className="text-[11px] text-slate-400">Transparent read / write trace</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-2.5 py-1 text-[10px] text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" />
          LIVE
        </div>
      </div>

      <div className="flex items-center gap-2 border-b border-white/5 bg-black/20 px-4 py-2 text-[10px] font-mono text-slate-500">
        <span className="text-cyan-300/80">●</span> read
        <span className="ml-2 text-violet-300/80">●</span> write
        <span className="ml-2 text-amber-300/80">●</span> pending
        <span className="ml-2 text-emerald-300/80">●</span> confirmed
        <span className="ml-2 text-rose-400/80">●</span> error
      </div>

      <div className="scanline relative flex-1 overflow-y-auto p-4 font-mono text-[12px] leading-6">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-cyan-400/[0.03] to-transparent" />
        <ul className="relative space-y-3">
          {entries.map((entry) => {
            const meta = kindMeta[entry.kind];
            const Icon = meta.icon;
            return (
              <li key={entry.id} className="fade-slide-up flex gap-3">
                <span className="mt-0.5 w-[72px] flex-none text-[10px] text-slate-500">{entry.time}</span>
                <span className={`mt-0.5 flex-none ${meta.className}`}>
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <span
                    className={`mr-2 inline-flex rounded border px-1.5 py-0.5 text-[9px] tracking-wider ${meta.badge}`}
                  >
                    {meta.label}
                  </span>
                  <span className="text-slate-300 break-words">{entry.message}</span>
                </div>
              </li>
            );
          })}
        </ul>
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-white/10 bg-black/20 px-4 py-2.5 text-[10px] text-slate-500">
        <span className="text-emerald-300/90">Safety:</span> irreversible actions require explicit user confirmation.
      </div>
    </div>
  );
}

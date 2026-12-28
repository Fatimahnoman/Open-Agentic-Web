"use client";

import { Activity, Trash2 } from "lucide-react";

export type ActivityEntry = {
  id: string;
  time: string;
  kind: "read" | "write";
  message: string;
};

type Props = {
  entries: ActivityEntry[];
  onClear: () => void;
};

export default function ActivityStrip({ entries, onClear }: Props) {
  return (
    <section
      aria-label="Incoming Agent Activity"
      className="glass-panel rounded-2xl px-4 py-3 sm:px-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" />
          <Activity className="h-3.5 w-3.5 text-slate-400" />
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-200">
            Incoming Agent Activity
          </h2>
          <span className="font-mono text-[10px] text-slate-500">read-only</span>
        </div>

        <button
          type="button"
          onClick={onClear}
          disabled={entries.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-violet-400/35 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Trash2 className="h-3 w-3" />
          Clear
        </button>
      </div>

      {entries.length === 0 ? (
        <p className="mt-2 font-mono text-[11px] text-slate-500">
          Waiting for partner-agent reads of /api/services or gated POST /api/quotes…
        </p>
      ) : (
        <ul className="mt-2 max-h-28 space-y-1.5 overflow-y-auto pr-1 font-mono text-[11px]">
          {entries.map((entry) => (
            <li key={entry.id} className="flex items-center gap-2 text-slate-300">
              <span className="text-slate-500">{entry.time}</span>
              <span
                className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${
                  entry.kind === "write"
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-sky-400/10 text-sky-300"
                }`}
              >
                {entry.kind === "write" ? "quote" : "read"}
              </span>
              <span className="min-w-0 truncate">{entry.message}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

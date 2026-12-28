"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle, ShieldCheck, X } from "lucide-react";
import { serviceLabel } from "@/lib/api";

export type RuntimeActionItem = {
  action: string;
  description?: string;
  origin?: string;
  effect?: string;
  arguments: Record<string, unknown>;
};

type Props = {
  open: boolean;
  items: RuntimeActionItem[] | null;
  onDecision: (confirmed: boolean) => void;
};

function displayValue(value: unknown): string {
  if (value === undefined || value === null || value === "") return "—";
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}

export default function ConfirmModal({ open, items, onDecision }: Props) {
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onDecision(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onDecision]);

  if (!open || !items || items.length === 0) return null;

  const primary = items[0];
  const args = primary.arguments || {};
  const isQuote = primary.action === "submit_quote_request";
  const serviceId = typeof args.service_id === "string" ? args.service_id : "";
  const rawKeys = Object.keys(args).filter(
    (key) =>
      ![
        "customer_name",
        "email",
        "service_id",
        "project_description",
        "budget",
        "timeline",
      ].includes(key),
  );

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#05070d]/75 backdrop-blur-sm"
        onClick={() => onDecision(false)}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Confirm irreversible action"
        className="modal-in glass-panel-strong relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent" />
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-400/25">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-emerald-300/90">
                Human confirmation required
              </p>
              <h2 className="mt-1 text-xl font-semibold text-white">
                {isQuote ? "Confirm quote request" : "Confirm action"}
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                This is an irreversible action. The browser will run it only after your explicit confirmation.
              </p>
            </div>
          </div>
          <button
            onClick={() => onDecision(false)}
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Cancel action"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 rounded-xl border border-white/10 bg-black/25 p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-500">
            Exact payload to be executed
          </div>
          <dl className="mt-3 space-y-2.5 text-sm">
            <div className="flex gap-3">
              <dt className="w-28 flex-none text-slate-500">Action</dt>
              <dd className="font-mono text-violet-200">{primary.action}</dd>
            </div>
            {primary.origin && (
              <div className="flex gap-3">
                <dt className="w-28 flex-none text-slate-500">Origin</dt>
                <dd className="font-mono text-xs text-slate-300 break-all">{primary.origin}</dd>
              </div>
            )}
            {isQuote ? (
              <>
                <div className="flex gap-3">
                  <dt className="w-28 flex-none text-slate-500">Customer</dt>
                  <dd className="text-white">{displayValue(args.customer_name)}</dd>
                </div>
                <div className="flex gap-3">
                  <dt className="w-28 flex-none text-slate-500">Email</dt>
                  <dd className="break-all text-white">{displayValue(args.email)}</dd>
                </div>
                <div className="flex gap-3">
                  <dt className="w-28 flex-none text-slate-500">Service</dt>
                  <dd className="text-white">
                    {serviceLabel(serviceId)}
                    {serviceId && (
                      <span className="block font-mono text-[11px] text-slate-400">{serviceId}</span>
                    )}
                  </dd>
                </div>
                <div className="flex gap-3">
                  <dt className="w-28 flex-none text-slate-500">Budget</dt>
                  <dd className="text-slate-200">{displayValue(args.budget)}</dd>
                </div>
                <div className="flex gap-3">
                  <dt className="w-28 flex-none text-slate-500">Timeline</dt>
                  <dd className="text-slate-200">{displayValue(args.timeline)}</dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="text-slate-500">Project description</dt>
                  <dd className="rounded-lg border border-white/5 bg-black/30 p-3 text-xs leading-5 text-slate-200">
                    {displayValue(args.project_description)}
                  </dd>
                </div>
              </>
            ) : (
              <div className="pt-1">
                <pre className="overflow-x-auto rounded-lg bg-black/30 p-3 font-mono text-xs text-slate-200">
                  {JSON.stringify(args, null, 2)}
                </pre>
              </div>
            )}
            {isQuote && rawKeys.length > 0 && (
              <div className="pt-1">
                <dt className="text-slate-500">Additional fields</dt>
                <dd className="mt-1">
                  <pre className="overflow-x-auto rounded-lg bg-black/30 p-2.5 font-mono text-xs text-slate-200">
                    {JSON.stringify(Object.fromEntries(rawKeys.map((k) => [k, args[k]])), null, 2)}
                  </pre>
                </dd>
              </div>
            )}
          </dl>
          {items.length > 1 && (
            <p className="mt-3 text-xs text-amber-200">
              + {items.length - 1} additional action(s) included in this confirmation batch.
            </p>
          )}
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-400/15 bg-amber-400/5 p-3 text-xs text-amber-100/90">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-none text-amber-300" />
          <p>
            This payload is sent directly from your browser to{" "}
            <code className="font-mono">/api/quotes</code> on the FastAPI backend and saved to SQLite.
            If any detail is wrong, cancel and correct it in chat.
          </p>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-white/10 pt-5">
          <button
            ref={cancelRef}
            onClick={() => onDecision(false)}
            className="btn-secondary rounded-xl px-4 py-2.5 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            onClick={() => onDecision(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-emerald-950 shadow-[0_10px_30px_-10px_rgba(16,185,129,0.8)] transition hover:translate-y-[-1px] hover:bg-emerald-300"
          >
            <ShieldCheck className="h-4 w-4" />
            Confirm &amp; Execute
          </button>
        </div>
      </div>
    </div>
  );
}

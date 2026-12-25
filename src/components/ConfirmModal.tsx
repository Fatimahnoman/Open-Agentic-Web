"use client";

import { useState } from "react";
import { AlertTriangle, Mail, ShieldCheck, X } from "lucide-react";

export type QuoteDraft = {
  service: string;
  budget: string;
  timeline: string;
  summary: string;
};

type Props = {
  open: boolean;
  draft: QuoteDraft | null;
  onClose: () => void;
  onConfirm: (email: string, draft: QuoteDraft) => void;
};

export default function ConfirmModal({ open, draft, onClose, onConfirm }: Props) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  if (!open || !draft) return null;

  const handleConfirm = () => {
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!ok) {
      setError("Enter a valid email so we can follow up.");
      return;
    }
    setError("");
    onConfirm(email.trim(), draft);
    setEmail("");
  };

  const handleClose = () => {
    setError("");
    setEmail("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[#05070d]/75 backdrop-blur-sm" onClick={handleClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Confirm quote request"
        className="modal-in glass-panel-strong relative z-10 w-full max-w-lg rounded-2xl p-6"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent" />
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-400/25">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-emerald-300/90">Human confirmation required</p>
              <h2 className="mt-1 text-xl font-semibold text-white">Confirm quote request</h2>
              <p className="mt-1 text-sm text-slate-400">
                This is an irreversible action. The agent will only submit after your explicit confirmation.
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 rounded-xl border border-white/10 bg-black/25 p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-500">Action summary</div>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex gap-3">
              <dt className="w-20 flex-none text-slate-500">Action</dt>
              <dd className="font-mono text-violet-200">submit_quote_request</dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-20 flex-none text-slate-500">Service</dt>
              <dd className="text-white">{draft.service}</dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-20 flex-none text-slate-500">Budget</dt>
              <dd className="text-slate-200">{draft.budget}</dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-20 flex-none text-slate-500">Timeline</dt>
              <dd className="text-slate-200">{draft.timeline}</dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-20 flex-none text-slate-500">Summary</dt>
              <dd className="text-slate-300">{draft.summary}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-5">
          <label htmlFor="confirm-email" className="mb-2 block text-sm font-medium text-slate-200">
            Your email for follow-up
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              id="confirm-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="input-glass w-full rounded-xl py-3 pl-10 pr-4 text-sm"
              autoComplete="email"
            />
          </div>
          {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-400/15 bg-amber-400/5 p-3 text-xs text-amber-100/90">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-none text-amber-300" />
          <p>By confirming, you instruct SFlyra Labs to receive this quote request. No payment is collected.</p>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-white/10 pt-5">
          <button onClick={handleClose} className="btn-secondary rounded-xl px-4 py-2.5 text-sm font-medium">
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-emerald-950 shadow-[0_10px_30px_-10px_rgba(16,185,129,0.8)] transition hover:translate-y-[-1px] hover:bg-emerald-300"
          >
            <ShieldCheck className="h-4 w-4" />
            Confirm &amp; Submit
          </button>
        </div>
      </div>
    </div>
  );
}

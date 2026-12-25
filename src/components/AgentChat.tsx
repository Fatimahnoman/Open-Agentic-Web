"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, Loader2, Send, ShieldCheck, Sparkles, User } from "lucide-react";
import type { AiSettings } from "./SettingsModal";
import type { QuoteDraft } from "./ConfirmModal";

export type ChatMessage = {
  id: string;
  role: "agent" | "user";
  text: string;
  meta?: string;
};

type Props = {
  settings: AiSettings;
  onOpenSettings: () => void;
  onLog: (kind: "read" | "write" | "pending" | "confirmed" | "system", message: string) => void;
  onRequestQuote: (draft: QuoteDraft) => void;
};

const quickPrompts = [
  "What services do you offer?",
  "I need an AI agent for my product",
  "Give me a quote for an MVP",
  "How do you handle safety?",
];

const serviceCatalog = [
  { key: "premium web", name: "Premium Web Experience", price: "$1,800", timeline: "1–2 weeks" },
  { key: "full-stack", name: "Full-Stack Product Build", price: "$3,500", timeline: "3–5 weeks" },
  { key: "ai", name: "AI & Agentic Systems", price: "$4,500", timeline: "3–6 weeks" },
  { key: "automation", name: "Automation & Integrations", price: "$2,200", timeline: "1–3 weeks" },
  { key: "mvp", name: "MVP Sprint", price: "$2,800", timeline: "2–4 weeks" },
  { key: "ux", name: "UX Audit & Revamp", price: "$1,200", timeline: "5–10 days" },
];

let messageCounter = 0;
function uid() {
  messageCounter += 1;
  return `msg-${messageCounter}`;
}

function detectService(text: string) {
  const t = text.toLowerCase();
  if (t.includes("agent") || t.includes("ai") || t.includes("chatbot") || t.includes("llm")) return serviceCatalog[2];
  if (t.includes("automation") || t.includes("integrat") || t.includes("webhook") || t.includes("crm")) return serviceCatalog[3];
  if (t.includes("mvp") || t.includes("startup") || t.includes("launch")) return serviceCatalog[4];
  if (t.includes("audit") || t.includes("revamp") || t.includes("redesign") || t.includes("ux")) return serviceCatalog[5];
  if (t.includes("full") || t.includes("dashboard") || t.includes("app") || t.includes("platform") || t.includes("saas")) return serviceCatalog[1];
  if (t.includes("website") || t.includes("landing") || t.includes("brand")) return serviceCatalog[0];
  return serviceCatalog[2];
}

function buildReply(input: string): { text: string; quoteDraft?: QuoteDraft; action: "none" | "quote" } {
  const t = input.toLowerCase();

  if (t.includes("service") || t.includes("offer") || t.includes("what do you do") || t.includes("help with")) {
    return {
      action: "none",
      text:
        "SFlyra Labs offers 6 core services:\n\n• Premium Web Experience — from $1,800 (1–2 weeks)\n• Full-Stack Product Build — from $3,500 (3–5 weeks)\n• AI & Agentic Systems — from $4,500 (3–6 weeks)\n• Automation & Integrations — from $2,200 (1–3 weeks)\n• MVP Sprint — from $2,800 (2–4 weeks)\n• UX Audit & Revamp — from $1,200 (5–10 days)\n\nTell me what you're building and I'll recommend the best fit.",
    };
  }

  if (t.includes("safe") || t.includes("security") || t.includes("confirm") || t.includes("irreversible")) {
    return {
      action: "none",
      text:
        "Safety is built in by design:\n\n• I can READ service/pricing info freely to help you.\n• I never submit forms or take irreversible actions silently.\n• Any quote request is prepared as a draft, then you must explicitly confirm it in a modal.\n• Your API key (BYOK) is stored only in your browser localStorage.\n\nThis keeps the human in control at every important step.",
    };
  }

  if (t.includes("quote") || t.includes("price") || t.includes("cost") || t.includes("budget") || t.includes("hire") || t.includes("build")) {
    const s = detectService(input);
    return {
      action: "quote",
      text:
        `Based on what you said, the best fit is ${s.name}.\n\n• Starting price: ${s.price}\n• Typical timeline: ${s.timeline}\n• Deliverable: scoped plan + production-ready build\n\nI can prepare a quote request draft now. I will only submit it after you review and confirm the details.`,
      quoteDraft: {
        service: s.name,
        budget: s.price + "+",
        timeline: s.timeline,
        summary: `Client requested a quote via the SFlyra agent for ${s.name}.`,
      },
    };
  }

  if (t.includes("hello") || t.includes("hi") || t.includes("hey")) {
    return {
      action: "none",
      text:
        "Hi — I'm the SFlyra Labs agent. I can explain our services, pricing, timelines, and help you prepare a quote request. What would you like to build?",
    };
  }

  const s = detectService(input);
  return {
    action: "none",
    text:
      `I can help with that. For projects like this, we usually recommend ${s.name} (${s.price}, ${s.timeline}).\n\nShare your goal, target users, and deadline — and if you'd like, I can draft a quote request for your confirmation.`,
  };
}

export default function AgentChat({ settings, onOpenSettings, onLog, onRequestQuote }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "agent",
      text: "Welcome to SFlyra Labs. I’m your in-browser agent. Ask me about services, pricing, or timelines — and when you’re ready, I can draft a quote request for your confirmation.",
      meta: "grounded on local site knowledge",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingDraft, setPendingDraft] = useState<QuoteDraft | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  const settingsLabel = useMemo(() => {
    const model = settings.model || "alibaba/qwen3.8-flash";
    return `${settings.provider} · ${model}`;
  }, [settings]);

  const submit = async (value: string) => {
    const text = value.trim();
    if (!text || busy) return;
    setInput("");
    setPendingDraft(null);
    const userMsg: ChatMessage = { id: uid(), role: "user", text };
    setMessages((m) => [...m, userMsg]);
    onLog("read", `Read user intent: "${text.slice(0, 72)}${text.length > 72 ? "…" : ""}"`);
    onLog("read", "Scanned local service catalog (services, pricing, timelines).");
    setBusy(true);

    const delay = 500 + Math.min(900, text.length * 12);
    await new Promise((r) => setTimeout(r, delay));

    const reply = buildReply(text);
    const agentMsg: ChatMessage = {
      id: uid(),
      role: "agent",
      text: reply.text,
      meta: settings.apiKey ? `ready via ${settings.provider}` : "demo mode (no key configured)",
    };
    setMessages((m) => [...m, agentMsg]);
    onLog("system", "Generated grounded response from local knowledge.");
    if (reply.action === "quote" && reply.quoteDraft) {
      setPendingDraft(reply.quoteDraft);
      onLog("write", `Prepared draft action: submit_quote_request (${reply.quoteDraft.service}).`);
      onLog("pending", "Awaiting explicit human confirmation before submitting.");
    }
    setBusy(false);
  };

  const handleConfirmDraft = () => {
    if (!pendingDraft) return;
    onRequestQuote(pendingDraft);
  };

  return (
    <div className="glass-panel-strong flex h-full min-h-[420px] flex-col overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/20 to-violet-500/20 ring-1 ring-white/10">
            <Bot className="h-5 w-5 text-cyan-200" />
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 pulse-dot" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">SFlyra Agent</h3>
            <p className="text-[11px] text-slate-400">Ask about services, pricing, and quotes</p>
          </div>
        </div>
        <button
          onClick={onOpenSettings}
          className="hidden rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[10px] text-slate-300 hover:bg-white/10 sm:block"
          title="Open AI settings"
        >
          <span className="font-mono">{settingsLabel}</span>
        </button>
      </div>

      <div className="border-b border-white/5 bg-black/20 px-4 py-2.5">
        <div className="flex flex-wrap gap-2">
          {quickPrompts.map((p) => (
            <button
              key={p}
              onClick={() => submit(p)}
              disabled={busy}
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] text-slate-300 transition hover:border-cyan-400/30 hover:bg-cyan-400/10 hover:text-cyan-100 disabled:opacity-50"
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`flex max-w-[92%] gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
              <div
                className={`mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-lg ring-1 ring-white/10 ${
                  m.role === "user" ? "bg-violet-500/20 text-violet-200" : "bg-cyan-400/15 text-cyan-200"
                }`}
              >
                {m.role === "user" ? <User className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
              </div>
              <div>
                <div
                  className={`rounded-2xl px-4 py-3 text-sm leading-6 whitespace-pre-line ${
                    m.role === "user"
                      ? "rounded-tr-md border border-violet-400/20 bg-violet-500/15 text-slate-100"
                      : "rounded-tl-md border border-white/10 bg-white/[0.05] text-slate-200"
                  }`}
                >
                  {m.text}
                </div>
                {m.meta && <div className="mt-1.5 px-1 text-[10px] text-slate-500">{m.meta}</div>}
              </div>
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-cyan-300" />
              Thinking with local context...
            </div>
          </div>
        )}
      </div>

      {pendingDraft && (
        <div className="border-t border-emerald-400/15 bg-emerald-400/[0.05] px-4 py-3 sm:px-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 flex-none text-emerald-300" />
              <div>
                <p className="text-sm font-medium text-emerald-200">Draft ready: quote request</p>
                <p className="text-[11px] text-slate-400">Review &amp; confirm before the agent submits anything.</p>
              </div>
            </div>
            <button
              onClick={handleConfirmDraft}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300"
            >
              Review &amp; Confirm
            </button>
          </div>
        </div>
      )}

      <div className="border-t border-white/10 p-3 sm:p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
          className="flex items-end gap-2"
        >
          <label htmlFor="agent-input" className="sr-only">Message the agent</label>
          <textarea
            id="agent-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit(input);
              }
            }}
            placeholder="Ask about services, pricing, or request a quote..."
            rows={2}
            className="input-glass min-h-[52px] flex-1 resize-none rounded-xl px-4 py-3 text-sm"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="btn-primary inline-flex h-[52px] w-[52px] flex-none items-center justify-center rounded-xl disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
        <p className="mt-2 px-1 text-[10px] text-slate-500">
          The agent uses local site knowledge in this demo. Configure BYOK in <button onClick={onOpenSettings} className="text-cyan-300/80 underline underline-offset-2 hover:text-cyan-200">AI Settings</button>.
        </p>
      </div>
    </div>
  );
}

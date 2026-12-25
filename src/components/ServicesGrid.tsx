import { Bot, Code2, Palette, Rocket, Sparkles, Workflow } from "lucide-react";

const services = [
  {
    icon: Palette,
    name: "Premium Web Experience",
    description:
      "High-conversion marketing sites and product pages with 3D visuals, motion, and brand-grade polish.",
    price: "From $1,800",
    timeline: "1–2 weeks",
    tags: ["Next.js", "Tailwind", "Motion"],
    accent: "cyan" as const,
  },
  {
    icon: Code2,
    name: "Full-Stack Product Build",
    description:
      "End-to-end web apps with auth, dashboards, APIs, and production-ready architecture.",
    price: "From $3,500",
    timeline: "3–5 weeks",
    tags: ["TypeScript", "Node", "Postgres"],
    accent: "violet" as const,
  },
  {
    icon: Bot,
    name: "AI & Agentic Systems",
    description:
      "Agent-ready interfaces, tool use, BYOK chat, and safe human-confirmed workflows.",
    price: "From $4,500",
    timeline: "3–6 weeks",
    tags: ["Agents", "RAG", "Tooling"],
    accent: "cyan" as const,
  },
  {
    icon: Workflow,
    name: "Automation & Integrations",
    description:
      "Connect your stack, automate ops, and ship reliable workflows that save real hours.",
    price: "From $2,200",
    timeline: "1–3 weeks",
    tags: ["APIs", "Webhooks", "CRM"],
    accent: "violet" as const,
  },
  {
    icon: Rocket,
    name: "MVP Sprint",
    description:
      "From idea to launch-ready MVP with sharp scope, rapid iteration, and measurable outcomes.",
    price: "From $2,800",
    timeline: "2–4 weeks",
    tags: ["Strategy", "UX", "Build"],
    accent: "cyan" as const,
  },
  {
    icon: Sparkles,
    name: "UX Audit & Revamp",
    description:
      "Audit your product, fix friction, and upgrade the UI into a premium, trustworthy experience.",
    price: "From $1,200",
    timeline: "5–10 days",
    tags: ["UX", "UI", "CRO"],
    accent: "violet" as const,
  },
];

export default function ServicesGrid() {
  return (
    <section id="services" className="relative px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs uppercase tracking-[0.28em] text-cyan-300/90">
            Services & Pricing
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
        </div>

        <div className="perspective-1200 mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {services.map((s) => {
            const Icon = s.icon;
            const accentClass = s.accent === "cyan" ? "tilt-card-cyan" : "";
            return (
              <article
                key={s.name}
                className={`tilt-card ${accentClass} glass-panel group relative overflow-hidden rounded-2xl p-6`}
              >
                <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-violet-500/10 blur-2xl transition group-hover:bg-cyan-400/15" />
                <div className="relative flex items-start justify-between gap-4">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ring-1 ring-white/10 ${
                      s.accent === "cyan"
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
                <p className="relative mt-2 text-sm leading-6 text-slate-400">
                  {s.description}
                </p>

                <div className="relative mt-5 flex items-end justify-between gap-4">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-slate-500">
                      Starting at
                    </div>
                    <div className="mt-1 text-xl font-semibold text-white">
                      <span className={s.accent === "cyan" ? "text-cyan-300" : "text-violet-300"}>
                        {s.price.replace("From ", "")}
                      </span>
                      <span className="ml-1 text-sm font-normal text-slate-500">USD</span>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">/project</div>
                </div>

                <div className="relative mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
                  {s.tags.map((tag) => (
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

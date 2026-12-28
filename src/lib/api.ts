/** Set NEXT_PUBLIC_API_BASE_URL on Vercel to the deployed FastAPI origin. */
export const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export type BackendService = {
  id: string;
  name: string;
  description: string;
  starting_price: number;
  currency: string;
  timeline: string;
  tags: string[];
};

/** Bundled copy of backend/services.py SERVICE_CATALOG, used only as an offline fallback. */
export const fallbackServices: BackendService[] = [
  {
    id: "premium-web-experience",
    name: "Premium Web Experience",
    description:
      "High-conversion marketing sites and product pages with 3D visuals, motion, and brand-grade polish.",
    starting_price: 1800,
    currency: "USD",
    timeline: "1–2 weeks",
    tags: ["Next.js", "Tailwind", "Motion"],
  },
  {
    id: "full-stack-product-build",
    name: "Full-Stack Product Build",
    description:
      "End-to-end web apps with auth, dashboards, APIs, and production-ready architecture.",
    starting_price: 3500,
    currency: "USD",
    timeline: "3–5 weeks",
    tags: ["TypeScript", "Node", "Postgres"],
  },
  {
    id: "ai-agentic-systems",
    name: "AI & Agentic Systems",
    description:
      "Agent-ready interfaces, tool use, BYOK chat, and safe human-confirmed workflows.",
    starting_price: 4500,
    currency: "USD",
    timeline: "3–6 weeks",
    tags: ["Agents", "RAG", "Tooling"],
  },
  {
    id: "automation-integrations",
    name: "Automation & Integrations",
    description:
      "Connect your stack, automate ops, and ship reliable workflows that save real hours.",
    starting_price: 2200,
    currency: "USD",
    timeline: "1–3 weeks",
    tags: ["APIs", "Webhooks", "CRM"],
  },
  {
    id: "mvp-sprint",
    name: "MVP Sprint",
    description:
      "From idea to launch-ready MVP with sharp scope, rapid iteration, and measurable outcomes.",
    starting_price: 2800,
    currency: "USD",
    timeline: "2–4 weeks",
    tags: ["Strategy", "UX", "Build"],
  },
  {
    id: "ux-audit-revamp",
    name: "UX Audit & Revamp",
    description:
      "Audit your product, fix friction, and upgrade the UI into a premium, trustworthy experience.",
    starting_price: 1200,
    currency: "USD",
    timeline: "5–10 days",
    tags: ["UX", "UI", "CRO"],
  },
];

export function serviceLabel(serviceId: string): string {
  return (
    fallbackServices.find((service) => service.id === serviceId)?.name || serviceId
  );
}

export function routerForProvider(provider: "otari" | "openrouter"): string {
  return provider === "openrouter"
    ? "https://openrouter.ai/api/v1"
    : "https://api.otari.ai/api/v1";
}

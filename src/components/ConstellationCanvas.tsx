"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  Database,
  Globe,
  Layers,
  Loader2,
  MessageSquare,
  Palette,
  Pause,
  Play,
  Rocket,
  Send,
  Server,
  Sparkles,
  Workflow,
  X,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { BackendService } from "@/lib/api";
import type { BeamState, MascotState, ToolBadgeState } from "@/lib/agent-chain";
import type { CatalogStatus } from "@/lib/use-services-catalog";

type ConstellationCanvasProps = {
  services: BackendService[];
  catalogStatus: CatalogStatus;
  mascot: MascotState;
  beams: BeamState[];
  toolBadge: ToolBadgeState | null;
  onAskAgent: (prompt: string) => void;
  onOpenChat: () => void;
  onOpenSettings: () => void;
};

type OrbitNode = {
  id: string;
  label: string;
  fullTitle: string;
  kind: "service" | "tech";
  ring: 0 | 1 | 2;
  baseAngle: number;
  color: string;
  icon: LucideIcon;
  service?: BackendService;
  techDescription?: string;
  relatedServiceId?: string;
  settingsAction?: boolean;
};

type PositionedNode = OrbitNode & { x: number; y: number };

const SERVICE_ICON_MAP: Record<string, LucideIcon> = {
  "premium-web-experience": Palette,
  "full-stack-product-build": Layers,
  "ai-agentic-systems": Bot,
  "automation-integrations": Workflow,
  "mvp-sprint": Rocket,
  "ux-audit-revamp": Sparkles,
};

const SERVICE_COLORS: Record<string, string> = {
  "premium-web-experience": "#38bdf8",
  "full-stack-product-build": "#818cf8",
  "ai-agentic-systems": "#c084fc",
  "automation-integrations": "#34d399",
  "mvp-sprint": "#a78bfa",
  "ux-audit-revamp": "#7dd3fc",
};

const SHORT_SERVICE_LABELS: Record<string, string> = {
  "premium-web-experience": "Premium Web",
  "full-stack-product-build": "Full-Stack Build",
  "ai-agentic-systems": "AI & Agentic Systems",
  "automation-integrations": "FastAPI Automation",
  "mvp-sprint": "MVP Sprint",
  "ux-audit-revamp": "UX Audit & Revamp",
};

const INNER_SERVICE_ORDER = ["ai-agentic-systems", "premium-web-experience", "automation-integrations"];

const TECH_TEMPLATES: Array<{
  id: string;
  label: string;
  fullTitle: string;
  color: string;
  icon: LucideIcon;
  description: string;
  relatedServiceId: string;
  settingsAction?: boolean;
}> = [
  {
    id: "tech-nextjs",
    label: "Next.js",
    fullTitle: "Full-Stack Next.js",
    color: "#38bdf8",
    icon: Code2,
    description:
      "Modern React + Next.js App Router builds with server components, streaming UI and crisp interactive frontends.",
    relatedServiceId: "premium-web-experience",
  },
  {
    id: "tech-mcp",
    label: "MCP Servers",
    fullTitle: "MCP Servers",
    color: "#a78bfa",
    icon: Server,
    description:
      "Model Context Protocol servers that safely expose tools, resources and prompts to AI agents like this one.",
    relatedServiceId: "ai-agentic-systems",
  },
  {
    id: "tech-fastapi",
    label: "FastAPI",
    fullTitle: "FastAPI Automation",
    color: "#34d399",
    icon: Zap,
    description:
      "High-performance Python FastAPI services — powering the live GET /api/services and POST /api/quotes endpoints behind this canvas.",
    relatedServiceId: "automation-integrations",
  },
  {
    id: "tech-rag",
    label: "RAG Pipelines",
    fullTitle: "RAG Pipelines",
    color: "#38bdf8",
    icon: Database,
    description:
      "Retrieval-augmented generation pipelines with semantic search and grounded context over your own documents and data.",
    relatedServiceId: "ai-agentic-systems",
  },
  {
    id: "tech-prompt",
    label: "Prompt Eng.",
    fullTitle: "Prompt Engineering",
    color: "#c084fc",
    icon: MessageSquare,
    description:
      "Structured prompts, tool schemas, guardrails and evaluation loops that keep LLM agents accurate and on-task.",
    relatedServiceId: "ai-agentic-systems",
  },
  {
    id: "tech-openrouter",
    label: "OpenRouter",
    fullTitle: "OpenRouter",
    color: "#7dd3fc",
    icon: Globe,
    description:
      "Multi-model LLM router supported via BYOK. Add your OpenRouter API key in AI Settings to power the agent with models like Claude, GPT or Qwen.",
    relatedServiceId: "ai-agentic-systems",
    settingsAction: true,
  },
  {
    id: "tech-otari",
    label: "Otari AI",
    fullTitle: "Otari AI",
    color: "#c4b5fd",
    icon: Sparkles,
    description:
      "Default LLM gateway for SFlyra's browser agent (api.otari.ai). Bring your own Otari key in AI Settings — keys never touch our FastAPI server.",
    relatedServiceId: "ai-agentic-systems",
    settingsAction: true,
  },
  {
    id: "tech-sqlite",
    label: "SQLite",
    fullTitle: "SQLite",
    color: "#34d399",
    icon: Database,
    description:
      "Embedded database storing confirmed quote requests in the quotes table with status=pending and Idempotency-Key protection.",
    relatedServiceId: "automation-integrations",
  },
];

function formatUsd(service: BackendService) {
  return `$${Number(service.starting_price).toLocaleString()}`;
}

function shortPrice(service: BackendService) {
  const p = Number(service.starting_price);
  if (p >= 1000 && p % 100 === 0) return `$${(p / 1000).toFixed(1)}k`;
  return `$${p.toLocaleString()}`;
}

function buildNodes(services: BackendService[]): OrbitNode[] {
  const inner: BackendService[] = [];
  for (const id of INNER_SERVICE_ORDER) {
    const found = services.find((s) => s.id === id);
    if (found) inner.push(found);
  }
  for (const s of services) {
    if (inner.length >= 3) break;
    if (!inner.some((i) => i.id === s.id)) inner.push(s);
  }
  const middle = services.filter((s) => !inner.some((i) => i.id === s.id));

  const serviceNodes: OrbitNode[] = [];
  inner.forEach((s, idx) => {
    const count = inner.length || 1;
    serviceNodes.push({
      id: s.id,
      label: SHORT_SERVICE_LABELS[s.id] || s.name,
      fullTitle: s.name,
      kind: "service",
      ring: 0,
      baseAngle: -Math.PI / 2 + 0.62 + (idx * 2 * Math.PI) / count,
      color: SERVICE_COLORS[s.id] || "#c084fc",
      icon: SERVICE_ICON_MAP[s.id] || Sparkles,
      service: s,
    });
  });
  middle.forEach((s, idx) => {
    const count = middle.length || 1;
    serviceNodes.push({
      id: s.id,
      label: SHORT_SERVICE_LABELS[s.id] || s.name,
      fullTitle: s.name,
      kind: "service",
      ring: 1,
      baseAngle: -Math.PI / 2 - 0.62 + (idx * 2 * Math.PI) / count,
      color: SERVICE_COLORS[s.id] || "#818cf8",
      icon: SERVICE_ICON_MAP[s.id] || Layers,
      service: s,
    });
  });

  const techNodes: OrbitNode[] = TECH_TEMPLATES.map((t, idx) => ({
    id: t.id,
    label: t.label,
    fullTitle: t.fullTitle,
    kind: "tech",
    ring: 2,
    baseAngle: 0.25 + (idx * Math.PI) / 4,
    color: t.color,
    icon: t.icon,
    techDescription: t.description,
    relatedServiceId: t.relatedServiceId,
    settingsAction: t.settingsAction,
  }));

  return [...serviceNodes, ...techNodes];
}

// Deterministic PRNG so SSR and first client render produce identical star fields.
function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export default function ConstellationCanvas({
  services,
  catalogStatus,
  mascot,
  beams,
  toolBadge,
  onAskAgent,
  onOpenChat,
  onOpenSettings,
}: ConstellationCanvasProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 1200, h: 780 });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [orbitPaused, setOrbitPaused] = useState(false);
  const [detailHover, setDetailHover] = useState(false);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const angleOffsetRef = useRef(0);
  const [angleOffset, setAngleOffset] = useState(0);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    };
  }, []);

  const scheduleHoverClear = () => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = setTimeout(() => setHoveredId(null), 320);
  };

  const cancelHoverClear = () => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  // Slow orbital drift (pauses on hover so planets stay easy to click, and respects reduced motion).
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || orbitPaused || hoveredId !== null || detailHover) return;
    let raf = 0;
    let last = performance.now();
    let lastPaint = last;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!document.hidden) {
        angleOffsetRef.current += dt * 0.026;
        if (now - lastPaint > 33) {
          setAngleOffset(angleOffsetRef.current);
          lastPaint = now;
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [orbitPaused, hoveredId, detailHover]);

  const nodes = useMemo(() => buildNodes(services), [services]);

  const stars = useMemo(() => {
    const rand = seededRandom(20261228);
    return Array.from({ length: 64 }, (_, i) => ({
      id: i,
      fx: rand(),
      fy: rand(),
      r: 0.6 + rand() * 1.3,
      o: 0.18 + rand() * 0.5,
    }));
  }, []);

  const isCompact = size.w < 640;
  const cx = size.w * 0.5;
  const cy = isCompact ? size.h * 0.54 : size.h * 0.53;

  const ringRadii = useMemo(() => {
    const w = size.w;
    const h = size.h;
    return [
      { rx: w * (isCompact ? 0.24 : 0.19), ry: h * (isCompact ? 0.12 : 0.15) },
      { rx: w * (isCompact ? 0.35 : 0.32), ry: h * (isCompact ? 0.21 : 0.25) },
      { rx: w * (isCompact ? 0.44 : 0.45), ry: h * (isCompact ? 0.31 : 0.35) },
    ];
  }, [size.w, size.h, isCompact]);

  const positionedNodes: PositionedNode[] = useMemo(() => {
    return nodes.map((node) => {
      const speedFactor = node.ring === 0 ? 1 : node.ring === 1 ? -0.85 : 0.6;
      const angle = node.baseAngle + angleOffset * speedFactor;
      const r = ringRadii[node.ring];
      return {
        ...node,
        x: Math.round((cx + Math.cos(angle) * r.rx) * 100) / 100,
        y: Math.round((cy + Math.sin(angle) * r.ry) * 100) / 100,
      };
    });
  }, [nodes, angleOffset, ringRadii, cx, cy]);

  const posMap = useMemo(() => {
    const map = new Map<string, PositionedNode>();
    for (const n of positionedNodes) map.set(n.id, n);
    return map;
  }, [positionedNodes]);

  const activeNodeId = hoveredId || selectedId;
  const activeNode = positionedNodes.find((n) => n.id === activeNodeId) || null;

  const beamTargets = useMemo(() => {
    const set = new Set<string>();
    for (const b of beams) {
      if (!b.done) b.targetIds.forEach((id) => set.add(id));
    }
    return set;
  }, [beams]);

  const relatedService = activeNode?.relatedServiceId
    ? services.find((s) => s.id === activeNode.relatedServiceId)
    : undefined;

  const moodGlow: Record<MascotState["mood"], string> = {
    idle: "rgba(139,92,246,0.65)",
    fetching: "rgba(16,185,129,0.85)",
    thinking: "rgba(167,139,250,0.85)",
    tool: "rgba(56,189,248,0.85)",
    confirm: "rgba(251,191,36,0.85)",
    success: "rgba(16,185,129,0.95)",
    cancelled: "rgba(244,63,94,0.7)",
    error: "rgba(244,63,94,0.85)",
    nokey: "rgba(251,191,36,0.8)",
  };

  const beamStroke = (tone: BeamState["tone"]) =>
    tone === "amber" ? "url(#beamAmber)" : tone === "rose" ? "url(#beamRose)" : "url(#beamEmerald)";

  const activeToolBeams = beams.filter((b) => b.done === false || Boolean(b.durationMs));

  return (
    <div className="relative mx-auto mt-6 max-w-7xl sm:mt-8">
      {/* Live tool telemetry + catalog status bar above canvas */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-2 sm:px-4">
        <div className="flex min-h-[34px] flex-wrap items-center gap-2" aria-live="polite">
          {toolBadge ? (
            <div
              data-testid="tool-call-badge"
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-medium shadow-lg backdrop-blur-xl transition-all duration-300 sm:text-xs ${
                toolBadge.status === "running"
                  ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-100 shadow-[0_0_30px_-6px_rgba(16,185,129,0.7)]"
                  : toolBadge.status === "ok"
                    ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200 shadow-[0_0_26px_-8px_rgba(16,185,129,0.75)]"
                    : toolBadge.status === "cancelled"
                      ? "border-amber-400/35 bg-amber-500/12 text-amber-200"
                      : "border-rose-400/40 bg-rose-500/15 text-rose-200"
              }`}
            >
              {toolBadge.status === "running" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-300" />
              ) : toolBadge.status === "ok" ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <Zap className="h-3.5 w-3.5" />
              )}
              <span>
                Tool call: {toolBadge.tool} ·{" "}
                {toolBadge.status === "running"
                  ? "running…"
                  : `${Math.max(1, Math.round(toolBadge.durationMs ?? 0))}ms`}
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/15 bg-violet-500/[0.06] px-3 py-1.5 font-mono text-[10.5px] text-violet-200/70 backdrop-blur-md sm:text-[11px]">
              <Zap className="h-3 w-3 text-violet-300/70" />
              Laser telemetry armed · tool calls fire beams from AI core
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] backdrop-blur-md">
            {catalogStatus === "live" ? (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" />
                <span className="text-emerald-300">Live from FastAPI</span>
              </>
            ) : catalogStatus === "fallback" ? (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                <span className="text-amber-300">Bundled catalog fallback</span>
              </>
            ) : (
              <>
                <Loader2 className="h-3 w-3 animate-spin text-sky-300" />
                <span className="text-sky-200">Syncing catalog…</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Constellation stage */}
      <div
        ref={stageRef}
        id="constellation-stage"
        onMouseLeave={scheduleHoverClear}
        className="relative h-[660px] w-full select-none overflow-hidden rounded-[28px] border border-violet-400/15 bg-[radial-gradient(ellipse_55%_50%_at_50%_50%,rgba(124,58,237,0.18),rgba(9,13,31,0.2)_70%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_30px_90px_-40px_rgba(0,0,0,0.9)] sm:h-[780px] lg:h-[800px]"
      >
        {/* Ambient glows */}
        <div className="ambient-orb left-[8%] top-[12%] h-52 w-52 bg-[#7C3AED]/20" />
        <div className="ambient-orb right-[10%] top-[18%] h-48 w-48 bg-[#38BDF8]/14" />
        <div className="ambient-orb bottom-[8%] left-[38%] h-44 w-44 bg-[#10B981]/10" />

        <svg
          width={size.w}
          height={size.h}
          viewBox={`0 0 ${size.w} ${size.h}`}
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="beamEmerald" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#c4b5fd" />
              <stop offset="45%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#34d399" />
            </linearGradient>
            <linearGradient id="beamAmber" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#c4b5fd" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
            <linearGradient id="beamRose" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#c4b5fd" />
              <stop offset="100%" stopColor="#fb7185" />
            </linearGradient>
            <filter id="beamGlowFilter" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Star field */}
          {stars.map((star) => (
            <circle
              key={star.id}
              cx={star.fx * size.w}
              cy={star.fy * size.h}
              r={star.r}
              fill="#e9d5ff"
              opacity={star.o}
            />
          ))}

          {/* Subtle constellation mesh between outer ring neighbors */}
          {positionedNodes
            .filter((n) => n.ring === 2)
            .map((node, idx, arr) => {
              const next = arr[(idx + 1) % arr.length];
              return (
                <line
                  key={`mesh-${node.id}`}
                  x1={node.x}
                  y1={node.y}
                  x2={next.x}
                  y2={next.y}
                  stroke="rgba(167,139,250,0.1)"
                  strokeWidth={1}
                />
              );
            })}

          {/* Constellation spokes from core to inner services (very faint) */}
          {positionedNodes
            .filter((n) => n.kind === "service")
            .map((n) => (
              <line
                key={`spoke-${n.id}`}
                x1={cx}
                y1={cy}
                x2={n.x}
                y2={n.y}
                stroke={n.color}
                strokeOpacity={0.08}
                strokeWidth={1}
                strokeDasharray="2 8"
              />
            ))}

          {/* Glowing orbital ellipses */}
          {ringRadii.map((r, idx) => (
            <g key={`ring-${idx}`}>
              <ellipse
                cx={cx}
                cy={cy}
                rx={r.rx}
                ry={r.ry}
                fill="none"
                stroke={idx === 0 ? "#a78bfa" : idx === 1 ? "#818cf8" : "#38bdf8"}
                strokeOpacity={0.07}
                strokeWidth={8}
              />
              <ellipse
                cx={cx}
                cy={cy}
                rx={r.rx}
                ry={r.ry}
                fill="none"
                stroke={idx === 0 ? "rgba(196,181,253,0.34)" : idx === 1 ? "rgba(129,140,248,0.26)" : "rgba(56,189,248,0.2)"}
                strokeWidth={idx === 0 ? 1.4 : 1.2}
                strokeDasharray={idx === 2 ? "5 7" : undefined}
              />
            </g>
          ))}

          {/* Subtle comm-link line from speech bubble HUD down to mascot core */}
          <line
            x1={cx}
            y1={88}
            x2={cx}
            y2={cy - (isCompact ? 44 : 62)}
            stroke="rgba(196,181,253,0.22)"
            strokeWidth={1}
            strokeDasharray="3 5"
          />

          {/* Laser beams from mascot core to active tool target nodes */}
          {activeToolBeams.map((beam) =>
            beam.targetIds.map((targetId, i) => {
              const target = posMap.get(targetId);
              if (!target) return null;
              const opacity = beam.done ? 0.38 : 1;
              return (
                <g
                  key={`beam-${beam.id}-${targetId}`}
                  opacity={opacity}
                  style={{ transition: "opacity 700ms ease" }}
                >
                  <line
                    x1={cx}
                    y1={cy}
                    x2={target.x}
                    y2={target.y}
                    stroke={beam.tone === "amber" ? "#fbbf24" : beam.tone === "rose" ? "#fb7185" : "#34d399"}
                    strokeWidth={beam.done ? 4 : 7}
                    strokeOpacity={0.22}
                    filter="url(#beamGlowFilter)"
                  />
                  <line
                    x1={cx}
                    y1={cy}
                    x2={target.x}
                    y2={target.y}
                    stroke={beamStroke(beam.tone)}
                    strokeWidth={beam.done ? 1.5 : 2.4}
                    strokeDasharray={beam.done ? undefined : "10 8"}
                    className={beam.done ? undefined : "beam-flow"}
                    strokeLinecap="round"
                    filter="url(#beamGlowFilter)"
                  />
                  {!beam.done && (
                    <circle r={4} fill="#ecfdf5" filter="url(#beamGlowFilter)">
                      <animateMotion
                        dur={`${0.75 + (i % 4) * 0.13}s`}
                        repeatCount="indefinite"
                        path={`M ${cx} ${cy} L ${target.x} ${target.y}`}
                      />
                    </circle>
                  )}
                </g>
              );
            }),
          )}
        </svg>

        {/* Orbital capsule nodes (compact frosted plaques, zero label stacking) */}
        {positionedNodes.map((node) => {
          const Icon = node.icon;
          const isSelected = selectedId === node.id;
          const isHovered = hoveredId === node.id;
          const isBeamHit = beamTargets.has(node.id);
          const highlighted = isSelected || isHovered || isBeamHit;

          return (
            <div
              key={node.id}
              data-node-wrapper={node.id}
              data-ring={node.ring}
              style={{ left: node.x, top: node.y }}
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
            >
              <button
                type="button"
                data-node-id={node.id}
                data-node-kind={node.kind}
                aria-label={node.fullTitle}
                aria-pressed={isSelected}
                onMouseEnter={() => {
                  cancelHoverClear();
                  setHoveredId(node.id);
                }}
                onMouseLeave={() => {
                  if (selectedId !== node.id) scheduleHoverClear();
                }}
                onFocus={() => {
                  cancelHoverClear();
                  setHoveredId(node.id);
                }}
                onBlur={() => setHoveredId((prev) => (prev === node.id ? null : prev))}
                onClick={() => setSelectedId((prev) => (prev === node.id ? null : node.id))}
                className={`group relative flex items-center gap-1.5 rounded-full border px-1.5 py-1 outline-none backdrop-blur-md transition-all duration-200 focus-visible:ring-2 focus-visible:ring-sky-400/70 sm:gap-2 sm:px-2.5 sm:py-1.5 ${
                  highlighted
                    ? "z-20 scale-105 border-violet-300/60 bg-[#1d1445]/95 shadow-[0_0_28px_-4px_rgba(139,92,246,0.85)]"
                    : "border-white/12 bg-[#0c0922]/80 shadow-[0_8px_24px_-10px_rgba(0,0,0,0.9)] hover:border-violet-300/40"
                }`}
              >
                {isBeamHit && (
                  <span className="pointer-events-none absolute inset-0 animate-ping rounded-full border-2 border-emerald-400/70" />
                )}
                <span
                  className="relative flex h-7 w-7 flex-none items-center justify-center rounded-full sm:h-8 sm:w-8"
                  style={{
                    background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.8) 0%, ${node.color} 34%, rgba(17,11,41,0.96) 90%)`,
                    boxShadow: highlighted
                      ? `0 0 20px -2px ${node.color}, 0 0 0 1.5px ${node.color}88`
                      : `0 0 14px -4px ${node.color}cc, inset 0 -3px 8px rgba(0,0,0,0.5)`,
                  }}
                >
                  <Icon className="h-3.5 w-3.5 text-white drop-shadow sm:h-4 sm:w-4" />
                </span>

                <span
                  className={`max-w-[96px] truncate text-[10px] font-medium leading-4 sm:max-w-[150px] sm:text-[11px] ${
                    highlighted ? "text-white" : "text-slate-200"
                  }`}
                >
                  {node.label}
                </span>

                {node.service && (
                  <span className="rounded bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-300 sm:text-[10px]">
                    {shortPrice(node.service)}
                  </span>
                )}
              </button>
            </div>
          );
        })}

        {/* Floating AI Mascot: 3D glowing sphere with 3D rings */}
        <div
          style={{ left: cx, top: cy }}
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
        >
          <button
            type="button"
            onClick={onOpenChat}
            aria-label="Open SFlyra AI chat"
            title="Chat with SFlyra AI"
            className="pointer-events-auto relative flex h-28 w-28 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-violet-300 sm:h-32 sm:w-32"
          >
            {/* 3D orbital rings around sphere */}
            <span className="sphere-ring-1 absolute h-24 w-24 rounded-full border border-violet-300/45 shadow-[0_0_16px_rgba(167,139,250,0.35)] sm:h-28 sm:w-28" />
            <span className="sphere-ring-2 absolute h-20 w-20 rounded-full border border-dashed border-sky-300/40 sm:h-24 sm:w-24" />

            {/* Outer aura */}
            <span
              className="absolute h-24 w-24 rounded-full blur-2xl transition-all duration-700 sm:h-28 sm:w-28"
              style={{ background: moodGlow[mascot.mood], opacity: 0.5 }}
            />

            {/* 3D sphere core */}
            <span
              className="sphere-core-pulse relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-full sm:h-24 sm:w-24"
              style={{
                background:
                  mascot.mood === "confirm" || mascot.mood === "nokey"
                    ? "radial-gradient(circle at 32% 26%, #fffbeb 0%, #fde68a 14%, #f59e0b 42%, #92400e 76%, #451a03 100%)"
                    : mascot.mood === "fetching" || mascot.mood === "success"
                      ? "radial-gradient(circle at 32% 26%, #ecfdf5 0%, #a7f3d0 14%, #34d399 38%, #6d28d9 74%, #1e1b4b 100%)"
                      : mascot.mood === "cancelled" || mascot.mood === "error"
                        ? "radial-gradient(circle at 32% 26%, #fff1f2 0%, #fda4af 16%, #e11d48 45%, #4c1d95 80%, #1e1b4b 100%)"
                        : "radial-gradient(circle at 32% 26%, #ffffff 0%, #e9d5ff 13%, #a78bfa 32%, #7c3aed 58%, #3b0764 88%, #1e1b4b 100%)",
                boxShadow: `0 0 50px -4px ${moodGlow[mascot.mood]}, inset -10px -14px 24px rgba(15,5,40,0.65), inset 6px 8px 18px rgba(255,255,255,0.28)`,
              }}
            >
              {/* Specular shine */}
              <span className="absolute left-4 top-3 h-4 w-6 -rotate-25 rounded-full bg-white/55 blur-[3px]" />

              {/* Cute glowing AI face */}
              <span className="relative mt-1 flex flex-col items-center">
                <span className="flex items-center gap-3.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-cyan-100 shadow-[0_0_12px_#38bdf8] animate-pulse" />
                  <span className="h-2.5 w-2.5 rounded-full bg-cyan-100 shadow-[0_0_12px_#38bdf8] animate-pulse" />
                </span>
                <span className="mt-2 h-2 w-5 rounded-b-full border-b-2 border-cyan-100/90" />
              </span>
            </span>
          </button>
        </div>

        {/* Mascot speech bubble (top HUD zone, clear of all orbital paths) */}
        <div
          aria-live="polite"
          data-testid="mascot-bubble-wrap"
          style={{ top: 12, left: cx }}
          className="pointer-events-none absolute z-20 w-[88%] max-w-[340px] -translate-x-1/2"
        >
          <div className="cosmic-glass-strong relative rounded-2xl px-3.5 py-2 text-center shadow-[0_16px_45px_-16px_rgba(0,0,0,0.85),0_0_28px_-12px_rgba(139,92,246,0.7)]">
            <div className="flex items-center justify-center gap-1.5 text-[8.5px] font-semibold uppercase tracking-[0.2em] text-violet-300">
              <Sparkles className="h-2.5 w-2.5" /> SFlyra AI Core
            </div>
            <p data-testid="mascot-bubble" className="mt-0.5 line-clamp-2 text-[11px] leading-4 text-slate-100">
              {mascot.message}
            </p>
            <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-b border-r border-violet-400/20 bg-[#120d2a]" />
          </div>
        </div>

        {/* Bottom HUD strip (orbit guide + motion controls) */}
        <div
          data-testid="constellation-hud"
          className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex items-center justify-between gap-2 sm:inset-x-4"
        >
          <div className="pointer-events-auto flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-white/10 bg-[#0c0922]/80 px-3 py-1.5 text-[10px] text-slate-300 backdrop-blur-xl sm:px-3.5 sm:text-[11px]">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#c084fc] shadow-[0_0_8px_#c084fc]" />
              <span className="hidden sm:inline">Inner ·</span> AI, Web &amp; Automation
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#818cf8] shadow-[0_0_8px_#818cf8]" />
              <span className="hidden sm:inline">Mid ·</span> Services
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#38bdf8] shadow-[0_0_8px_#38bdf8]" />
              Tech stack
            </span>
          </div>

          <button
            type="button"
            onClick={() => setOrbitPaused((p) => !p)}
            className="pointer-events-auto inline-flex flex-none items-center gap-1.5 rounded-full border border-white/10 bg-[#0c0922]/80 px-2.5 py-1.5 text-[10px] text-slate-200 backdrop-blur-xl transition hover:border-violet-400/40 hover:text-white sm:px-3 sm:text-[11px]"
            aria-label={orbitPaused ? "Resume orbit motion" : "Pause orbit motion"}
          >
            {orbitPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            <span className="hidden sm:inline">{orbitPaused ? "Resume orbits" : "Pause orbits"}</span>
          </button>
        </div>
      </div>

      {/* Docked node detail panel — sits below the stage so it never covers orbiting planets */}
      {activeNode && (
        <div
          data-testid="node-detail-card"
          onMouseEnter={() => {
            cancelHoverClear();
            setDetailHover(true);
          }}
          onMouseLeave={() => {
            setDetailHover(false);
            if (!selectedId) setHoveredId(null);
          }}
          className="cosmic-glass-strong fade-slide-up relative z-30 mt-3 rounded-2xl p-4 sm:p-5"
        >
          <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr] lg:items-center">
            <div className="min-w-0">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-10 w-10 flex-none items-center justify-center rounded-xl ring-1 ring-white/15"
                    style={{ background: `${activeNode.color}22`, color: activeNode.color }}
                  >
                    <activeNode.icon className="h-5 w-5" />
                  </span>
                  <div>
                    <span
                      className={`inline-block rounded px-1.5 py-0.5 text-[8.5px] font-semibold uppercase tracking-wider ${
                        activeNode.kind === "service"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-violet-500/20 text-violet-200"
                      }`}
                    >
                      {activeNode.kind === "service" ? "Live FastAPI Service" : "Core Tech Stack"}
                    </span>
                    <h3 className="mt-0.5 text-base font-semibold leading-6 text-white">{activeNode.fullTitle}</h3>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close detail card"
                  onClick={() => {
                    setSelectedId(null);
                    setHoveredId(null);
                    setDetailHover(false);
                  }}
                  className="rounded-md p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-2.5 text-xs leading-5 text-slate-300 sm:text-[13px] sm:leading-6">
                {activeNode.service ? activeNode.service.description : activeNode.techDescription}
              </p>

              {activeNode.service && activeNode.service.tags?.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {activeNode.service.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-slate-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-violet-400/15 bg-violet-500/[0.07] p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Starting price</div>
                  <div className="mt-1 text-base font-semibold text-white">
                    {activeNode.service
                      ? `${formatUsd(activeNode.service)} ${activeNode.service.currency || "USD"}`
                      : relatedService
                        ? formatUsd(relatedService)
                        : "Custom"}
                  </div>
                  {!activeNode.service && relatedService && (
                    <div className="mt-0.5 truncate text-[10px] text-slate-400">in {relatedService.name}</div>
                  )}
                </div>
                <div className="rounded-xl border border-sky-400/15 bg-sky-500/[0.07] p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Timeline</div>
                  <div className="mt-1 flex items-center gap-1.5 text-base font-semibold text-sky-200">
                    <Clock className="h-3.5 w-3.5 flex-none text-sky-300" />
                    <span className="truncate">
                      {activeNode.service ? activeNode.service.timeline : relatedService?.timeline || "2–6 weeks"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {activeNode.service ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onAskAgent(
                          `Tell me more about ${activeNode.service!.name} (${activeNode.service!.id}), pricing and timeline.`,
                        )
                      }
                      className="btn-secondary inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-medium"
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> Ask AI
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAskAgent(
                          `I'd like to request a quote for ${activeNode.service!.name} (service_id: ${activeNode.service!.id}). Please check the service and help me submit a quote request.`,
                        )
                      }
                      className="btn-primary inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold"
                    >
                      Get quote <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onAskAgent(
                          `How does SFlyra use ${activeNode.fullTitle} in its projects? Recommend a service and share starting price and timeline.`,
                        )
                      }
                      className="btn-primary inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold"
                    >
                      <Send className="h-3.5 w-3.5" /> Ask AI
                    </button>
                    {activeNode.settingsAction && (
                      <button
                        type="button"
                        onClick={onOpenSettings}
                        className="btn-secondary inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-medium"
                      >
                        <Cpu className="h-3.5 w-3.5" /> Connect key
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick prompt shortcuts */}
      <div className="mt-4 flex items-center gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:justify-center">
        <span className="hidden text-[11px] text-slate-400 sm:inline">Try asking:</span>
        {[
          "What services do you offer?",
          "Compare AI & Agentic Systems vs MVP Sprint",
          "I want to request a quote.",
        ].map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onAskAgent(prompt)}
            className="whitespace-nowrap rounded-full border border-violet-400/20 bg-violet-500/[0.08] px-3 py-1.5 text-[11px] text-violet-100 transition hover:border-sky-400/40 hover:bg-sky-500/10 hover:text-white"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}

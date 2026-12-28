import { API_BASE, type BackendService } from "./api";

export type RuntimePhase = "booting" | "ready" | "error";

export type RuntimeStatusInfo = {
  phase: RuntimePhase;
  hasKey: boolean;
  turnActive: boolean;
  model: string;
};

export type AgentChainEvent =
  | { type: "user_prompt"; text: string }
  | { type: "llm_start"; model: string }
  | { type: "llm_end"; model: string; durationMs?: number; toolCalls?: string[]; error?: string }
  | { type: "tool_start"; spanId?: string; callId?: string; tool: string; args: Record<string, unknown> }
  | {
      type: "tool_end";
      spanId?: string;
      callId?: string;
      tool: string;
      durationMs?: number;
      status: "ok" | "error" | "cancelled";
      reason?: string;
      quoteId?: string;
      args?: Record<string, unknown>;
    }
  | { type: "confirm_request"; action: string; serviceId?: string }
  | { type: "confirm_decision"; confirmed: boolean }
  | { type: "turn_end"; durationMs?: number; preview?: string; error?: string }
  | { type: "reset" };

export type ChainStepKind = "user" | "llm" | "tool" | "gate" | "final";
export type ChainStepStatus = "active" | "done" | "error" | "pending" | "cancelled";

export type ChainStep = {
  id: string;
  kind: ChainStepKind;
  title: string;
  subtitle?: string;
  status: ChainStepStatus;
  badge?: string;
  model?: string;
  latencyMs?: number;
  callId?: string;
  spanId?: string;
  quoteId?: string;
};

export type GateStatus = "none" | "pending" | "submitting" | "confirmed" | "cancelled" | "error";

export type ChainState = {
  steps: ChainStep[];
  turnActive: boolean;
  gateStatus: GateStatus;
  lastQuoteId?: string;
  activeTool: string | null;
  lastModel: string;
};

export type MascotMood =
  | "idle"
  | "fetching"
  | "thinking"
  | "tool"
  | "confirm"
  | "success"
  | "cancelled"
  | "error"
  | "nokey";

export type MascotState = {
  mood: MascotMood;
  message: string;
};

export type BeamState = {
  id: string;
  tool: string;
  targetIds: string[];
  tone: "emerald" | "amber" | "rose";
  done: boolean;
  durationMs?: number;
};

export type ToolBadgeState = {
  id: string;
  tool: string;
  durationMs?: number;
  status: "running" | "ok" | "error" | "cancelled";
};

export const initialChainState: ChainState = {
  steps: [],
  turnActive: false,
  gateStatus: "none",
  lastQuoteId: undefined,
  activeTool: null,
  lastModel: "",
};

let stepCounter = 0;
function nextStepId(prefix: string) {
  stepCounter += 1;
  return `${prefix}-${stepCounter}`;
}

export function formatLatency(ms?: number): string | null {
  if (typeof ms !== "number" || !Number.isFinite(ms)) return null;
  return `${Math.max(1, Math.round(ms))}ms`;
}

function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

function toolSubtitle(tool: string, args?: Record<string, unknown>): string {
  const serviceId = typeof args?.service_id === "string" ? args.service_id : "";
  if (tool === "website_get_services") return `GET ${API_BASE}/api/services`;
  if (tool === "website_get_service") return `GET ${API_BASE}/api/services/${serviceId || "…"}`;
  if (tool === "website_submit_quote_request") {
    return serviceId ? `POST /api/quotes · ${serviceId}` : "POST /api/quotes";
  }
  return tool;
}

export function toolTargetNodeIds(
  tool: string,
  args: Record<string, unknown> | undefined,
  services: BackendService[],
): string[] {
  const serviceIds = services.map((s) => s.id);
  if (tool === "website_get_services") return serviceIds;
  if (tool === "website_get_service" || tool === "website_submit_quote_request") {
    const sid = typeof args?.service_id === "string" ? args.service_id : "";
    if (sid && serviceIds.includes(sid)) return [sid];
    return serviceIds.slice(0, 3);
  }
  return [];
}

function patchStep(
  steps: ChainStep[],
  match: (s: ChainStep) => boolean,
  patch: Partial<ChainStep>,
): ChainStep[] {
  let index = -1;
  for (let i = steps.length - 1; i >= 0; i--) {
    if (match(steps[i])) {
      index = i;
      break;
    }
  }
  if (index === -1) return steps;
  return steps.map((s, i) => (i === index ? { ...s, ...patch } : s));
}

export function reduceChainState(state: ChainState, event: AgentChainEvent): ChainState {
  switch (event.type) {
    case "reset":
      return { ...initialChainState, lastModel: state.lastModel };

    case "user_prompt":
      return {
        ...initialChainState,
        turnActive: true,
        lastModel: state.lastModel,
        steps: [
          {
            id: nextStepId("user"),
            kind: "user",
            title: "User prompt received",
            subtitle: truncate(event.text, 120) || "Prompt sent",
            status: "done",
            badge: "PROMPT",
          },
        ],
      };

    case "llm_start": {
      const hasPriorLlm = state.steps.some((s) => s.kind === "llm");
      const steps = state.steps.map((s) =>
        s.kind === "llm" && s.status === "active" ? { ...s, status: "done" as const } : s,
      );
      return {
        ...state,
        lastModel: event.model || state.lastModel,
        steps: [
          ...steps,
          {
            id: nextStepId("llm"),
            kind: "llm",
            title: hasPriorLlm ? "Agent reasoning · LLM synthesis" : "Agent thinking · LLM call",
            subtitle: hasPriorLlm
              ? "Reading tool results & composing answer…"
              : "Scanning SFlyra capabilities across the constellation…",
            model: event.model,
            status: "active",
            badge: "LLM",
          },
        ],
      };
    }

    case "llm_end": {
      const steps = patchStep(
        state.steps,
        (s) => s.kind === "llm" && s.status === "active",
        {
          status: event.error ? "error" : "done",
          model: event.model || state.lastModel,
          latencyMs: event.durationMs,
          badge: event.error ? "ERROR" : "LLM",
          subtitle: event.error
            ? truncate(event.error, 110)
            : event.toolCalls?.length
              ? `Chose tool${event.toolCalls.length > 1 ? "s" : ""}: ${event.toolCalls.join(", ")}`
              : "Model response streamed",
        },
      );
      return { ...state, steps };
    }

    case "tool_start": {
      if (event.tool === "website_submit_quote_request") {
        const hasGate = state.steps.some((s) => s.kind === "gate");
        const gatePatch: Partial<ChainStep> = {
          status: "active",
          badge: "PREPARING",
          subtitle: toolSubtitle(event.tool, event.args),
        };
        const steps = hasGate
          ? patchStep(state.steps, (s) => s.kind === "gate", gatePatch)
          : [
              ...state.steps,
              {
                id: nextStepId("gate"),
                kind: "gate" as const,
                title: "Human confirmation gate",
                subtitle: gatePatch.subtitle,
                status: "active" as const,
                badge: "PREPARING",
              },
            ];
        return { ...state, steps, activeTool: event.tool, gateStatus: "submitting" };
      }
      return {
        ...state,
        activeTool: event.tool,
        steps: [
          ...state.steps,
          {
            id: nextStepId("tool"),
            kind: "tool",
            title: event.tool,
            subtitle: toolSubtitle(event.tool, event.args),
            status: "active",
            badge: event.tool.startsWith("website_get") ? "READ" : "TOOL",
            callId: event.callId,
            spanId: event.spanId,
          },
        ],
      };
    }

    case "tool_end": {
      if (event.tool === "website_submit_quote_request") {
        if (event.status === "cancelled") {
          return {
            ...state,
            activeTool: null,
            gateStatus: "cancelled",
            steps: patchStep(state.steps, (s) => s.kind === "gate", {
              status: "cancelled",
              badge: "CANCELLED",
              subtitle: "Human declined — nothing was sent",
              latencyMs: event.durationMs,
            }),
          };
        }
        if (event.status === "ok" && event.quoteId) {
          return {
            ...state,
            activeTool: null,
            gateStatus: "confirmed",
            lastQuoteId: event.quoteId,
            steps: patchStep(state.steps, (s) => s.kind === "gate", {
              status: "done",
              badge: `CONFIRMED`,
              subtitle: `Saved to SQLite · quote_id (${event.quoteId.slice(0, 8)}…)`,
              quoteId: event.quoteId,
              latencyMs: event.durationMs,
            }),
          };
        }
        return {
          ...state,
          activeTool: null,
          gateStatus: "error",
          steps: patchStep(state.steps, (s) => s.kind === "gate", {
            status: "error",
            badge: "NOT SAVED",
            subtitle: truncate(event.reason || "Backend did not save the quote", 110),
            latencyMs: event.durationMs,
          }),
        };
      }

      const matchTool = (s: ChainStep) =>
        s.kind === "tool" &&
        s.title === event.tool &&
        (event.spanId
          ? s.spanId === event.spanId
          : event.callId
            ? s.callId === event.callId
            : s.status === "active");

      const subtitle =
        event.status === "error"
          ? truncate(event.reason || `${event.tool} failed`, 110)
          : event.tool === "website_get_services"
            ? `GET ${API_BASE}/api/services · catalog loaded`
            : toolSubtitle(event.tool, event.args);

      return {
        ...state,
        activeTool: null,
        steps: patchStep(state.steps, matchTool, {
          status: event.status === "error" ? "error" : "done",
          latencyMs: event.durationMs,
          subtitle,
          badge: event.status === "error" ? "ERROR" : event.tool.startsWith("website_get") ? "READ" : "DONE",
        }),
      };
    }

    case "confirm_request": {
      const patch: Partial<ChainStep> = {
        status: "pending",
        badge: "PENDING CONFIRMATION",
        subtitle: "Awaiting human confirmation",
      };
      const steps = state.steps.some((s) => s.kind === "gate")
        ? patchStep(state.steps, (s) => s.kind === "gate", patch)
        : [
            ...state.steps,
            {
              id: nextStepId("gate"),
              kind: "gate" as const,
              title: "Human confirmation gate",
              subtitle: "Awaiting human confirmation",
              status: "pending" as const,
              badge: "PENDING CONFIRMATION",
            },
          ];
      return { ...state, steps, gateStatus: "pending" };
    }

    case "confirm_decision": {
      if (!event.confirmed) {
        return {
          ...state,
          gateStatus: "cancelled",
          steps: patchStep(state.steps, (s) => s.kind === "gate", {
            status: "cancelled",
            badge: "CANCELLED",
            subtitle: "Cancelled — nothing was sent",
          }),
        };
      }
      return {
        ...state,
        gateStatus: "submitting",
        steps: patchStep(state.steps, (s) => s.kind === "gate", {
          status: "active",
          badge: "APPROVED",
          subtitle: "Approved — sending to FastAPI…",
        }),
      };
    }

    case "turn_end": {
      const settled = state.steps.map((s) =>
        s.status === "active" ? { ...s, status: "done" as const } : s,
      );
      return {
        ...state,
        turnActive: false,
        activeTool: null,
        steps: [
          ...settled,
          {
            id: nextStepId("final"),
            kind: "final",
            title: event.error ? "Turn stopped" : "Final response",
            subtitle: event.error
              ? truncate(event.error, 110)
              : event.preview
                ? truncate(event.preview, 110)
                : "Full reply ready in the chat panel",
            status: event.error ? "error" : "done",
            badge: event.error ? "ERROR" : "DONE",
            latencyMs: event.durationMs,
          },
        ],
      };
    }

    default:
      return state;
  }
}

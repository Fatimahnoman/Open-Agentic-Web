
const here = (file) => new URL(file, import.meta.url);

const load = async (file) => {
  const response = await fetch(here(file));

  if (!response.ok) {
    throw new Error(`Could not load ${file}: HTTP ${response.status}`);
  }

  return response.json();
};

const keys = new Map();

let configPromise;

async function getApiBase() {
  if (!configPromise) {
    configPromise = load("./site-config.json").then((config) => {
      if (typeof config.apiBase !== "string" || !config.apiBase.trim()) {
        throw new Error("site-config.json must contain a valid apiBase.");
      }

      return config.apiBase.trim().replace(/\/+$/, "");
    });
  }

  return configPromise;
}

async function readResponse(response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();
  return { message: text || `HTTP ${response.status}` };
}

function getErrorMessage(data) {
  if (typeof data.detail === "string") return data.detail;
  if (data.detail?.message) return data.detail.message;
  if (Array.isArray(data.detail)) {
    return data.detail.map((item) => item.msg).filter(Boolean).join("; ");
  }

  return data.message || "The request was refused.";
}

async function apiGet(path, options = {}) {
  const apiBase = await getApiBase();
  const response = await fetch(`${apiBase}${path}`, {
    method: "GET",
    headers: { Accept: "application/json" }
  });

  const data = await readResponse(response);

  if (response.status === 404 && options.notFoundIsNull) {
    return null;
  }

  if (!response.ok) {
    throw new Error(getErrorMessage(data));
  }

  return data;
}

export function registerActions(actions) {
  actions.register({
    name: "get_services",
    description:
      "Read the live SFlyra Labs service catalog, including service IDs, descriptions, starting prices and timelines. Call before answering service questions or submitting a quote.",
    effect: "read",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false
    },
    execute: async () => {
      const data = await apiGet("/api/services");

      const services = Array.isArray(data)
        ? data
        : data.services;

      if (!Array.isArray(services)) {
        throw new Error("The backend returned an unexpected services response.");
      }

      return { services };
    }
  });

  actions.register({
    name: "get_service",
    description:
      "Read the current details of one service using its exact service ID from website_get_services.",
    effect: "read",
    inputSchema: {
      type: "object",
      properties: {
        service_id: {
          type: "string",
          minLength: 2,
          maxLength: 100,
          description: "Exact service ID returned by website_get_services."
        }
      },
      required: ["service_id"],
      additionalProperties: false
    },
    execute: async ({ service_id }) => {
      if (!service_id?.trim()) {
        return { ok: false, reason: "A service ID is required." };
      }

      const data = await apiGet(
        `/api/services/${encodeURIComponent(service_id.trim())}`,
        { notFoundIsNull: true }
      );

      if (!data) {
        return {
          ok: false,
          reason: `No service was found with ID "${service_id.trim()}".`
        };
      }

      return { service: data };
    }
  });

  const text = (description, minLength, maxLength) => ({
    type: "string",
    description,
    minLength,
    maxLength
  });

  actions.register({
    name: "submit_quote_request",
    description:
      "Submit a visitor's quote request to SFlyra Labs. Use only information the visitor provided. Required: customer name, email, service ID and project description. The browser handles visitor confirmation.",
    effect: "irreversible",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: [
        "customer_name",
        "email",
        "service_id",
        "project_description"
      ],
      properties: {
        customer_name: text("The visitor's name.", 2, 120),
        email: text("The visitor's email address.", 5, 254),
        service_id: text("The exact service ID from website_get_services.", 2, 100),
        project_description: text(
          "The project description in the visitor's own words.",
          10,
          3000
        ),
        budget: text("Budget stated by the visitor, if provided.", 0, 100),
        timeline: text("Timeline stated by the visitor, if provided.", 0, 100)
      }
    },
    execute: submit
  });
}

async function submit(args) {
  const apiBase = await getApiBase();
  const body = JSON.stringify(args);

  if (!keys.has(body)) {
    keys.set(body, crypto.randomUUID());
  }

  const response = await fetch(`${apiBase}/api/quotes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "Idempotency-Key": keys.get(body)
    },
    body
  });

  const data = await readResponse(response);

  if (response.status >= 500) {
    throw new Error(`Backend server error: HTTP ${response.status}`);
  }

  if (response.ok) {
    return data;
  }

  return {
    ok: false,
    reason: getErrorMessage(data)
  };
}

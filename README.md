# 🏢 SFlyra Labs Provider Hub — Site 1

> **Built for the Cognizant Open Agentic Web Challenge 2027**  
> The official **Provider Hub & Agentic Backend** for **SFlyra Labs**, exposing live digital engineering services, structured manifests, action bridges, and idempotent quote creation for cross-site AI agents like **SFlyra Agent Universe (Site 2)**.

---

## 🌐 Live Deployments & Links

| Component | URL |
| :--- | :--- |
| **🏢 Site 1 (Provider Hub)** | [https://open-agentic-web-frontend.vercel.app](https://open-agentic-web-frontend.vercel.app) |
| **🚀 Site 2 (Client Concierge)** | [https://open-agentic-web-site-2.vercel.app](https://open-agentic-web-site-2.vercel.app) |
| **⚙️ Backend Provider API** | [https://open-agentic-web-ivory.vercel.app](https://open-agentic-web-ivory.vercel.app) |
| **📄 Agent Manifest** | [`/agent-manifest.json`](https://open-agentic-web-frontend.vercel.app/agent-manifest.json) |
| **🕸️ Network Spec** | [`/sflyra_labs.network.json`](https://open-agentic-web-frontend.vercel.app/sflyra_labs.network.json) |

---

## 🔌 Exposed Agentic Tools & Endpoints

| Tool | Method | Endpoint | Purpose |
| :--- | :--- | :--- | :--- |
| `get_services` | `GET` | `/api/services` | Returns all 6 live SFlyra services with pricing and timelines |
| `get_service` | `GET` | `/api/services/{id}` | Fetches details for a specific service |
| `submit_quote_request` | `POST` | `/api/quotes` | Creates a live quote request (requires `Idempotency-Key` header) |

---

## 🔒 Cross-Site Trust & Security

- **`peer_policy.mode`:** `allowlist`
- **`allowed_peers`:** Explicitly trusts:
  - `https://open-agentic-web-site-2.vercel.app`
  - `https://open-agentic-web-frontend.vercel.app`
  - `https://open-agentic-web-ivory.vercel.app`
- **Idempotency:** Write operations (`POST /api/quotes`) enforce `Idempotency-Key` headers to prevent duplicate submissions from autonomous agents.

---

## ✅ Cognizant `check_partner.mjs` Verification

Verified using the official validator from [`cognizant-ai-labs/agentic-web`](https://github.com/cognizant-ai-labs/agentic-web):

```powershell
node agentic-web/skills/agentify-website/scripts/check_partner.mjs [https://open-agentic-web-frontend.vercel.app/sflyra_labs](https://open-agentic-web-frontend.vercel.app/sflyra_labs) --origin [https://open-agentic-web-site-2.vercel.app](https://open-agentic-web-site-2.vercel.app)
```

**Output:**
```text
Read: [https://open-agentic-web-frontend.vercel.app/agent-manifest.json](https://open-agentic-web-frontend.vercel.app/agent-manifest.json) (200)
Read: [https://open-agentic-web-frontend.vercel.app/sflyra_labs.network.json](https://open-agentic-web-frontend.vercel.app/sflyra_labs.network.json) (200)
Read: [https://open-agentic-web-frontend.vercel.app/links.json](https://open-agentic-web-frontend.vercel.app/links.json) (200)
Read: [https://open-agentic-web-frontend.vercel.app/bridge/action-bridge.html](https://open-agentic-web-frontend.vercel.app/bridge/action-bridge.html) (200)
Read: [https://open-agentic-web-frontend.vercel.app/runtime/action-bridge.js](https://open-agentic-web-frontend.vercel.app/runtime/action-bridge.js) (200)
Read: [https://open-agentic-web-frontend.vercel.app/bridge/agent-manifest.json](https://open-agentic-web-frontend.vercel.app/bridge/agent-manifest.json) (200)

OK: [https://open-agentic-web-frontend.vercel.app/sflyra_labs](https://open-agentic-web-frontend.vercel.app/sflyra_labs) can be called from [https://open-agentic-web-site-2.vercel.app](https://open-agentic-web-site-2.vercel.app).
```
<img width="694" height="385" alt="Screenshot 2027-01-02 113956" src="https://github.com/user-attachments/assets/1904e0f5-7d6f-4b5d-a1da-6ac91e78090a" />

---

## 👥 Team SFlyra Labs

- **Fatimah Noman** — Agentic AI Engineering, Cross-Site Validation & Submission
- **Alishba Fatima** — Backend API, Agentic Manifests & Linking
- **Summiya Ashraf** — Frontend UI/UX & Vercel Deployment

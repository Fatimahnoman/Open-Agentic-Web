import { Bot, Code2, Database, Palette, Rocket, Sparkles, Workflow } from "lucide-react";
import type { BackendService } from "@/lib/api";
import { API_BASE } from "@/lib/api";
import type { CatalogStatus } from "@/lib/use-services-catalog";

const iconPool = [Palette, Code2, Bot, Workflow, Rocket, Sparkles];

type Props = {
  services: BackendService[];
  status: CatalogStatus;
};

function formatPrice(service: BackendService) {
  return `$${Number(service.starting_price).toLocaleString()}`;
}

export default function ServicesGrid({ services, status }: Props) {
  return (
    <section id="services" aria-label="Service catalog">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-200">
            Service Catalog
          </h2>
          <span className="font-mono text-[11px] text-slate-500">GET /api/services</span>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px]">
          <Database className="h-3.5 w-3.5 text-slate-400" />
          {status === "live" ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" />
              Live from FastAPI · {API_BASE}
            </span>
          ) : status === "fallback" ? (
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Backend unreachable ({API_BASE}) — showing bundled catalog
            </span>
          ) : (
            <span className="text-slate-400">Connecting to backend…</span>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((service, index) => {
          const Icon = iconPool[index % iconPool.length];
          const accent = index % 2 === 1 ? "text-violet-300 bg-violet-500/10" : "text-sky-300 bg-sky-400/10";

          return (
            <article
              key={service.id}
              className="glass-panel flex flex-col rounded-2xl p-5 sm:p-6"
            >
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ring-white/10 ${accent}`}>
                <Icon className="h-5 w-5" />
              </span>

              <h3 className="mt-4 text-base font-semibold leading-6 text-white">{service.name}</h3>
              <p className="mt-0.5 font-mono text-[10.5px] text-slate-500">{service.id}</p>
              <p className="mt-2.5 flex-1 text-sm leading-6 text-slate-400">{service.description}</p>

              <div className="mt-5 flex items-end justify-between gap-3 border-t border-white/[0.08] pt-4">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-slate-500">Starting price</div>
                  <div className="mt-1 text-lg font-semibold text-white">
                    {formatPrice(service)}
                    <span className="ml-1.5 text-xs font-normal text-slate-500">{service.currency || "USD"}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase tracking-[0.16em] text-slate-500">Timeline</div>
                  <div className="mt-1 text-xs font-medium text-sky-200">{service.timeline}</div>
                </div>
              </div>

              {service.tags?.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {service.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-white/[0.08] bg-black/20 px-2 py-0.5 text-[10px] text-slate-400"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

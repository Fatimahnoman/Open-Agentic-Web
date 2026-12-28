"use client";

import { useEffect, useState } from "react";
import { API_BASE, fallbackServices, type BackendService } from "./api";

export type CatalogStatus = "loading" | "live" | "fallback";

export function useServicesCatalog() {
  const [services, setServices] = useState<BackendService[]>(fallbackServices);
  const [status, setStatus] = useState<CatalogStatus>("loading");

  useEffect(() => {
    const controller = new AbortController();

    fetch(`${API_BASE}/api/services`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: { services?: BackendService[] } | BackendService[]) => {
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.services)
            ? data.services
            : null;
        if (!list?.length) throw new Error("Empty services response");
        setServices(list);
        setStatus("live");
      })
      .catch((error) => {
        if (error?.name === "AbortError") return;
        setServices(fallbackServices);
        setStatus("fallback");
      });

    return () => controller.abort();
  }, []);

  return { services, status };
}

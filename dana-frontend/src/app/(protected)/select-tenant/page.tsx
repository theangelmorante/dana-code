"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { getStoredAccessToken, logoutClient } from "@/lib/session";
import { tenantOriginForSlug } from "@/lib/tenant-host";

type WorkspaceResponse = {
  businesses: { id: string; name: string; slug: string }[];
  isSystemAdmin: boolean;
};

export default function SelectTenantPage() {
  const [data, setData] = useState<WorkspaceResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const token = getStoredAccessToken();
    if (!token) {
      void logoutClient().then(() => {
        window.location.href = "/login";
      });
      return;
    }
    apiFetch<WorkspaceResponse>("/api/v1/me/context", { accessToken: token })
      .then(setData)
      .catch((e: Error) => setErr(e.message));
  }, []);

  useEffect(() => {
    if (!data) return;
    if (!data.isSystemAdmin && data.businesses.length > 0) {
      window.location.replace(`${tenantOriginForSlug(data.businesses[0].slug)}/`);
    }
  }, [data]);

  if (err) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
        {err}
      </div>
    );
  }

  if (!data) {
    return (
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Cargando negocios…
      </p>
    );
  }

  if (!data.isSystemAdmin && data.businesses.length > 0) {
    return (
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Redirigiendo a tu espacio de trabajo…
      </p>
    );
  }

  if (data.businesses.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Sin negocios
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Crea uno con la API{" "}
          <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">
            POST /api/v1/businesses
          </code>{" "}
          o pide acceso a un administrador.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Elegir negocio
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Vista de administrador de plataforma: elige en qué negocio trabajar (p. ej.{" "}
          <span className="font-mono text-xs">central-perk.localhost</span>).
        </p>
      </div>
      <ul className="space-y-2">
        {data.businesses.map((b) => (
          <li key={b.id}>
            <Link
              href={tenantOriginForSlug(b.slug)}
              className="flex flex-col rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm transition hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/80"
            >
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                {b.name}
              </span>
              <span className="mt-0.5 font-mono text-xs text-zinc-500">
                {tenantOriginForSlug(b.slug)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

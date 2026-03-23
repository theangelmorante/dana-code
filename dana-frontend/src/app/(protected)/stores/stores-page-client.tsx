"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { useWorkspace } from "@/lib/workspace-context";
import { canCreateStore, canSeeStoresList } from "@/lib/workspace-access";
import { getStoredAccessToken, setStoreContext } from "@/lib/session";

type StoreRow = {
  id: string;
  name: string;
  addressLine1: string | null;
  city: string | null;
  countryCode: string | null;
};

type StoresPageResponse = {
  items: StoreRow[];
  total: number;
  page: number;
  pageSize: number;
};

function CreateStoreModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const token = getStoredAccessToken();
    if (!token) return;
    setSaving(true);
    setErr(null);
    try {
      await apiFetch<StoreRow>("/api/v1/stores", {
        method: "POST",
        accessToken: token,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          addressLine1: addressLine1.trim() || undefined,
          city: city.trim() || undefined,
          countryCode: countryCode.trim() || undefined,
        }),
      });
      onCreated();
      onClose();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Error al crear");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal
      aria-labelledby="new-store-title"
    >
      <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-4 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
        <h2
          id="new-store-title"
          className="text-lg font-semibold text-zinc-900 dark:text-zinc-100"
        >
          Nueva tienda
        </h2>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className="block text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">Nombre</span>
            <input
              required
              className="mt-1 w-full rounded border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-950"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">Dirección</span>
            <input
              className="mt-1 w-full rounded border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-950"
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">Ciudad</span>
            <input
              className="mt-1 w-full rounded border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-950"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">País (ISO 2)</span>
            <input
              maxLength={2}
              className="mt-1 w-full rounded border border-zinc-300 px-2 py-1.5 text-sm uppercase dark:border-zinc-600 dark:bg-zinc-950"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
            />
          </label>
          {err && (
            <p className="text-sm text-red-600 dark:text-red-400">{err}</p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              className="rounded-md px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              onClick={onClose}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
            >
              {saving ? "Creando…" : "Crear"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function StoresPageClient() {
  const router = useRouter();
  const { workspace, loading, refetch } = useWorkspace();
  const allowed = !loading && canSeeStoresList(workspace);
  const canCreate = canCreateStore(workspace);

  const [page, setPage] = useState(1);
  const pageSize = 12;
  const [data, setData] = useState<StoresPageResponse | null>(null);
  const [listErr, setListErr] = useState<string | null>(null);
  const [listLoading, setListLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const loadList = useCallback(() => {
    const token = getStoredAccessToken();
    if (!token || !allowed) return;
    setListLoading(true);
    setListErr(null);
    const q = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    void apiFetch<StoresPageResponse>(`/api/v1/stores?${q}`, {
      accessToken: token,
    })
      .then(setData)
      .catch((e: Error) => setListErr(e.message))
      .finally(() => setListLoading(false));
  }, [allowed, page, pageSize]);

  useEffect(() => {
    queueMicrotask(() => loadList());
  }, [loadList]);

  function goToStore(id: string) {
    setStoreContext(false, id);
    router.push("/store");
    router.refresh();
  }

  async function onCreated() {
    void refetch();
    const token = getStoredAccessToken();
    if (!token) return;
    try {
      const summary = await apiFetch<StoresPageResponse>(
        `/api/v1/stores?page=1&pageSize=${pageSize}`,
        { accessToken: token },
      );
      const lastPage = Math.max(1, Math.ceil(summary.total / pageSize));
      setPage(lastPage);
    } catch {
      loadList();
    }
  }

  if (loading) {
    return (
      <p className="text-sm text-zinc-500 dark:text-zinc-400">Cargando…</p>
    );
  }

  if (!allowed) {
    return (
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
          Tiendas
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          No tienes permiso para ver el listado de tiendas. Si necesitas gestionar
          varias tiendas, contacta al administrador del negocio.
        </p>
        <button
          type="button"
          className="text-sm font-medium text-zinc-900 underline dark:text-zinc-100"
          onClick={() => router.push("/store")}
        >
          Ir a mi tienda
        </button>
      </div>
    );
  }

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const fromIdx = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const toIdx = total === 0 ? 0 : Math.min(page * pageSize, total);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Tiendas
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {total === 0
              ? "Ninguna tienda en este alcance."
              : `Mostrando ${fromIdx}–${toIdx} de ${total}`}
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
            onClick={() => setCreateOpen(true)}
          >
            Nueva tienda
          </button>
        )}
      </div>

      {listErr && (
        <p className="text-sm text-red-600 dark:text-red-400">{listErr}</p>
      )}
      {listLoading && !data && (
        <p className="text-sm text-zinc-500">Cargando listado…</p>
      )}

      <ul className="grid gap-3 sm:grid-cols-2">
        {(data?.items ?? []).map((s) => {
          const sub = [s.city, s.countryCode].filter(Boolean).join(" · ");
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => goToStore(s.id)}
                className="flex w-full flex-col items-stretch rounded-lg border border-zinc-200 bg-white p-4 text-left shadow-sm transition hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-zinc-600 dark:hover:bg-zinc-800/80"
              >
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {s.name}
                </span>
                {s.addressLine1 ? (
                  <span className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    {s.addressLine1}
                  </span>
                ) : null}
                {sub ? (
                  <span className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-500">
                    {sub}
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>

      {total > 0 && (
        <nav
          className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800"
          aria-label="Paginación"
        >
          <button
            type="button"
            disabled={page <= 1 || listLoading}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-40 dark:border-zinc-600"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Anterior
          </button>
          <span className="text-sm text-zinc-600 dark:text-zinc-400">
            Página {page} de {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages || listLoading}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-40 dark:border-zinc-600"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Siguiente
          </button>
        </nav>
      )}

      {createOpen && (
        <CreateStoreModal
          onClose={() => setCreateOpen(false)}
          onCreated={onCreated}
        />
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { StoreDashboardSection } from "@/components/store/StoreDashboardSection";
import { useDashboardScopeKey } from "@/hooks/use-dashboard-refresh-key";
import { apiFetch } from "@/lib/api-client";
import { useWorkspace } from "@/lib/workspace-context";
import {
  canManageStores,
  canSeeStoresList,
} from "@/lib/workspace-access";
import {
  getStoredAccessToken,
  getStoredStoreId,
  getStoreScopeAll,
  setStoreContext,
} from "@/lib/session";

type StoreDetail = {
  id: string;
  name: string;
  addressLine1: string | null;
  city: string | null;
  countryCode: string | null;
};

function EditStoreModal({
  store,
  onClose,
  onSaved,
}: {
  store: StoreDetail;
  onClose: () => void;
  onSaved: (s: StoreDetail) => void;
}) {
  const [name, setName] = useState(store.name);
  const [addressLine1, setAddressLine1] = useState(store.addressLine1 ?? "");
  const [city, setCity] = useState(store.city ?? "");
  const [countryCode, setCountryCode] = useState(store.countryCode ?? "");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const token = getStoredAccessToken();
    if (!token) return;
    setSaving(true);
    setErr(null);
    try {
      const updated = await apiFetch<StoreDetail>(`/api/v1/stores/${store.id}`, {
        method: "PATCH",
        accessToken: token,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          addressLine1: addressLine1.trim() || undefined,
          city: city.trim() || undefined,
          countryCode: countryCode.trim() || undefined,
        }),
      });
      onSaved(updated);
      onClose();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal
      aria-labelledby="edit-store-title"
    >
      <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-4 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
        <h2
          id="edit-store-title"
          className="text-lg font-semibold text-zinc-900 dark:text-zinc-100"
        >
          Editar tienda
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
              {saving ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function StorePageClient() {
  const router = useRouter();
  const scopeKey = useDashboardScopeKey();
  const { workspace, refetch } = useWorkspace();
  const manage = canManageStores(workspace);
  const showStoresLink = canSeeStoresList(workspace);

  const [store, setStore] = useState<StoreDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  /** Evita hydration mismatch: leer localStorage solo en el cliente. */
  const [scopeMode, setScopeMode] = useState<"init" | "aggregate" | "detail">(
    "init",
  );

  useEffect(() => {
    queueMicrotask(() => {
      if (getStoreScopeAll() || !getStoredStoreId()) {
        setScopeMode("aggregate");
      } else {
        setScopeMode("detail");
      }
    });
  }, [scopeKey]);

  const loadStore = useCallback(() => {
    const token = getStoredAccessToken();
    const sid = getStoredStoreId();
    if (!token || !sid || getStoreScopeAll()) {
      setStore(null);
      setErr(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setErr(null);
    void apiFetch<StoreDetail>(`/api/v1/stores/${sid}`, { accessToken: token })
      .then(setStore)
      .catch((e: Error) => {
        setStore(null);
        setErr(e.message);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    queueMicrotask(() => loadStore());
  }, [scopeKey, loadStore]);

  async function handleDelete() {
    if (!store) return;
    const msg =
      "¿Eliminar esta tienda de forma permanente? Se eliminarán inventario, ventas y accesos asociados a esta tienda.";
    if (!window.confirm(msg)) return;
    const token = getStoredAccessToken();
    if (!token) return;
    try {
      await apiFetch(`/api/v1/stores/${store.id}`, {
        method: "DELETE",
        accessToken: token,
      });
    } catch (e: unknown) {
      window.alert(e instanceof Error ? e.message : "No se pudo eliminar");
      return;
    }
    const deletedId = store.id;
    void refetch();
    if (getStoredStoreId() === deletedId) {
      setStoreContext(true, null);
    }
    if (canSeeStoresList(workspace)) {
      router.push("/stores");
    } else {
      router.push("/");
    }
    router.refresh();
  }

  if (scopeMode === "init") {
    return (
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        Cargando…
      </p>
    );
  }

  if (scopeMode === "aggregate") {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Tienda
        </h1>
        <p className="max-w-xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Selecciona una tienda concreta en la barra superior para ver su ficha,
          dirección y el mismo panel de métricas que en inicio.
        </p>
        {showStoresLink && (
          <Link
            href="/stores"
            className="inline-flex text-sm font-medium text-zinc-900 underline dark:text-zinc-100"
          >
            Ver listado de tiendas
          </Link>
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        Cargando tienda…
      </p>
    );
  }

  if (err || !store) {
    return (
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
          Tienda
        </h1>
        <p className="text-sm text-red-600 dark:text-red-400">
          {err ?? "No se pudo cargar la tienda."}
        </p>
        {showStoresLink && (
          <Link
            href="/stores"
            className="text-sm font-medium text-zinc-900 underline dark:text-zinc-100"
          >
            Ir a tiendas
          </Link>
        )}
      </div>
    );
  }

  const subtitle = [store.addressLine1, store.city, store.countryCode]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            {store.name}
          </h1>
          {subtitle ? (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {subtitle}
            </p>
          ) : null}
        </div>
        {manage && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800"
              onClick={() => setEditOpen(true)}
            >
              Editar
            </button>
            <button
              type="button"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-800 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
              onClick={() => void handleDelete()}
            >
              Eliminar
            </button>
          </div>
        )}
      </header>

      {editOpen && (
        <EditStoreModal
          store={store}
          onClose={() => setEditOpen(false)}
          onSaved={(s) => setStore(s)}
        />
      )}

      <StoreDashboardSection scopeKey={scopeKey} />
    </div>
  );
}

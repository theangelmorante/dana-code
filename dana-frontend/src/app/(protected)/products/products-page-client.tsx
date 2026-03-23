"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { formatMoney } from "@/components/dashboard/format-dashboard";
import { apiFetch } from "@/lib/api-client";
import { useWorkspace } from "@/lib/workspace-context";
import { canManageProducts } from "@/lib/workspace-access";
import { getStoredAccessToken } from "@/lib/session";
import Link from "next/link";

type ListItem = {
  id: string;
  sku: string;
  name: string;
  salePrice: number;
  quantityOnHand: number;
  measureUnit: { code: string; label: string; symbol: string | null };
  primaryImageUrl: string | null;
};

type ListResponse = {
  items: ListItem[];
  total: number;
  page: number;
  pageSize: number;
};

function CreateProductModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [description, setDescription] = useState("");
  const [measureUnitCode, setMeasureUnitCode] = useState("UNIT");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const token = getStoredAccessToken();
    if (!token) return;
    const sp = Number(salePrice);
    if (Number.isNaN(sp) || sp < 0) {
      setErr("Precio de venta inválido");
      return;
    }
    setSaving(true);
    setErr(null);
    try {
      await apiFetch("/api/v1/products", {
        method: "POST",
        accessToken: token,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sku: sku.trim(),
          name: name.trim(),
          salePrice: sp,
          description: description.trim() || undefined,
          measureUnitCode: measureUnitCode.trim() || undefined,
          purchasePrice:
            purchasePrice.trim() === ""
              ? undefined
              : Number(purchasePrice),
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
      aria-labelledby="new-product-title"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg border border-zinc-200 bg-white p-4 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
        <h2
          id="new-product-title"
          className="text-lg font-semibold text-zinc-900 dark:text-zinc-100"
        >
          Nuevo producto
        </h2>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          El producto aparecerá en esta lista cuando tenga inventario en la(s)
          tienda(s) del alcance actual. Puedes añadir stock desde{" "}
          <Link href="/inventory" className="underline">
            Inventario
          </Link>
          .
        </p>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className="block text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">SKU</span>
            <input
              required
              className="mt-1 w-full rounded border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-950"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
            />
          </label>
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
            <span className="text-zinc-600 dark:text-zinc-400">
              Precio venta
            </span>
            <input
              required
              type="number"
              step="0.01"
              min={0}
              className="mt-1 w-full rounded border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-950"
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">
              Precio compra (opc.)
            </span>
            <input
              type="number"
              step="0.01"
              min={0}
              className="mt-1 w-full rounded border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-950"
              value={purchasePrice}
              onChange={(e) => setPurchasePrice(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">
              Unidad (código)
            </span>
            <input
              className="mt-1 w-full rounded border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-950"
              value={measureUnitCode}
              onChange={(e) => setMeasureUnitCode(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">
              Descripción (opc.)
            </span>
            <textarea
              rows={2}
              className="mt-1 w-full rounded border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-950"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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

export function ProductsPageClient() {
  const router = useRouter();
  const { workspace, loading: ctxLoading } = useWorkspace();
  const manage = canManageProducts(workspace);

  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [data, setData] = useState<ListResponse | null>(null);
  const [listErr, setListErr] = useState<string | null>(null);
  const [listLoading, setListLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const loadList = useCallback(() => {
    const token = getStoredAccessToken();
    if (!token) return;
    setListLoading(true);
    setListErr(null);
    const q = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    void apiFetch<ListResponse>(`/api/v1/products?${q}`, { accessToken: token })
      .then(setData)
      .catch((e: Error) => setListErr(e.message))
      .finally(() => setListLoading(false));
  }, [page, pageSize]);

  useEffect(() => {
    queueMicrotask(() => loadList());
  }, [loadList]);

  async function removeProduct(id: string, name: string) {
    if (!window.confirm(`¿Eliminar el producto "${name}"?`)) return;
    const token = getStoredAccessToken();
    if (!token) return;
    try {
      await apiFetch(`/api/v1/products/${id}`, {
        method: "DELETE",
        accessToken: token,
      });
      loadList();
    } catch (e: unknown) {
      window.alert(e instanceof Error ? e.message : "No se pudo eliminar");
    }
  }

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const fromIdx = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const toIdx = total === 0 ? 0 : Math.min(page * pageSize, total);

  if (ctxLoading && !workspace) {
    return (
      <p className="text-sm text-zinc-500 dark:text-zinc-400">Cargando…</p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Productos
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Catálogo en el alcance de tienda seleccionado arriba.{" "}
            {total === 0
              ? "Sin productos con stock en este alcance."
              : `Mostrando ${fromIdx}–${toIdx} de ${total}`}
          </p>
        </div>
        {manage && (
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
            onClick={() => setCreateOpen(true)}
          >
            Agregar producto
          </button>
        )}
      </div>

      {listErr && (
        <p className="text-sm text-red-600 dark:text-red-400">{listErr}</p>
      )}
      {listLoading && !data && (
        <p className="text-sm text-zinc-500">Cargando…</p>
      )}

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50/80 dark:border-zinc-800 dark:bg-zinc-800/40">
              <th className="px-4 py-3 font-semibold text-zinc-700 dark:text-zinc-300">
                {" "}
              </th>
              <th className="px-4 py-3 font-semibold text-zinc-700 dark:text-zinc-300">
                SKU
              </th>
              <th className="px-4 py-3 font-semibold text-zinc-700 dark:text-zinc-300">
                Nombre
              </th>
              <th className="px-4 py-3 font-semibold text-zinc-700 dark:text-zinc-300">
                Precio
              </th>
              <th className="px-4 py-3 font-semibold text-zinc-700 dark:text-zinc-300">
                Unidad
              </th>
              <th className="px-4 py-3 text-right font-semibold text-zinc-700 dark:text-zinc-300">
                Stock
              </th>
              {manage && (
                <th className="px-4 py-3 text-right font-semibold text-zinc-700 dark:text-zinc-300">
                  Acciones
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {(data?.items ?? []).map((row) => (
              <tr
                key={row.id}
                className="cursor-pointer border-b border-zinc-100 transition hover:bg-zinc-50 dark:border-zinc-800/80 dark:hover:bg-zinc-800/50"
                onClick={() => router.push(`/products/${row.id}`)}
              >
                <td className="px-4 py-3">
                  <div className="flex size-10 items-center justify-center overflow-hidden rounded-md bg-zinc-100 dark:bg-zinc-800">
                    {row.primaryImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={row.primaryImageUrl}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : null}
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                  {row.sku}
                </td>
                <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">
                  {row.name}
                </td>
                <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                  {formatMoney(row.salePrice)}
                </td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                  {row.measureUnit.label}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-zinc-800 dark:text-zinc-200">
                  {row.quantityOnHand}
                </td>
                {manage && (
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      className="text-sm font-medium text-red-600 hover:underline dark:text-red-400"
                      onClick={(e) => {
                        e.stopPropagation();
                        void removeProduct(row.id, row.name);
                      }}
                    >
                      Eliminar
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {total === 0 && !listLoading && (
          <p className="px-4 py-8 text-center text-sm text-zinc-500">
            No hay productos con inventario en las tiendas seleccionadas.
          </p>
        )}
      </div>

      {total > 0 && (
        <nav
          className="flex flex-wrap items-center justify-between gap-3"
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
        <CreateProductModal
          onClose={() => setCreateOpen(false)}
          onCreated={() => loadList()}
        />
      )}
    </div>
  );
}

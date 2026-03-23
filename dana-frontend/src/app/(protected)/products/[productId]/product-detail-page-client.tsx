"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  defaultDashboardDateRange,
  formatMoney,
} from "@/components/dashboard/format-dashboard";
import { apiFetch } from "@/lib/api-client";
import { useWorkspace } from "@/lib/workspace-context";
import { canManageProducts } from "@/lib/workspace-access";
import { getStoredAccessToken } from "@/lib/session";

type ProductDetail = {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  salePrice: number;
  purchasePrice: number | null;
  measureUnit: {
    id: string;
    code: string;
    label: string;
    symbol: string | null;
  };
  images: {
    id: string;
    url: string;
    sortOrder: number;
    createdAt: string;
  }[];
};

type Analytics = {
  period: { from: string; to: string };
  profitInPeriod: { profit: number; revenue: number };
  recentSales: {
    lineId: string;
    saleId: string;
    soldAt: string;
    storeName: string;
    quantity: number;
    lineRevenue: number;
  }[];
  sellers: {
    rank: number;
    userId: string;
    displayName: string;
    email: string | null;
    saleCount: number;
    revenue: number;
    margin: number;
  }[];
};

function EditProductModal({
  product,
  onClose,
  onSaved,
}: {
  product: ProductDetail;
  onClose: () => void;
  onSaved: (p: ProductDetail) => void;
}) {
  const [sku, setSku] = useState(product.sku);
  const [name, setName] = useState(product.name);
  const [salePrice, setSalePrice] = useState(String(product.salePrice));
  const [purchasePrice, setPurchasePrice] = useState(
    product.purchasePrice != null ? String(product.purchasePrice) : "",
  );
  const [description, setDescription] = useState(product.description ?? "");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const token = getStoredAccessToken();
    if (!token) return;
    const sp = Number(salePrice);
    if (Number.isNaN(sp) || sp < 0) {
      setErr("Precio inválido");
      return;
    }
    setSaving(true);
    setErr(null);
    try {
      const updated = await apiFetch<ProductDetail>(
        `/api/v1/products/${product.id}`,
        {
          method: "PATCH",
          accessToken: token,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sku: sku.trim(),
            name: name.trim(),
            salePrice: sp,
            description: description.trim() || undefined,
            purchasePrice:
              purchasePrice.trim() === ""
                ? undefined
                : Number(purchasePrice),
          }),
        },
      );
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
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg border border-zinc-200 bg-white p-4 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          Editar producto
        </h2>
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
              Descripción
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
              {saving ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ProductDetailPageClient() {
  const params = useParams();
  const router = useRouter();
  const productId = params.productId as string;
  const { workspace } = useWorkspace();
  const manage = canManageProducts(workspace);

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [{ from, to }, setRange] = useState(defaultDashboardDateRange);
  const [newImageUrl, setNewImageUrl] = useState("");

  const loadProduct = useCallback(() => {
    const token = getStoredAccessToken();
    if (!token || !productId) return;
    setLoading(true);
    setErr(null);
    void apiFetch<ProductDetail>(`/api/v1/products/${productId}`, {
      accessToken: token,
    })
      .then(setProduct)
      .catch((e: Error) => {
        setProduct(null);
        setErr(e.message);
      })
      .finally(() => setLoading(false));
  }, [productId]);

  const loadAnalytics = useCallback(() => {
    const token = getStoredAccessToken();
    if (!token || !productId) return;
    const q = new URLSearchParams({ from, to, recentLimit: "30" });
    void apiFetch<Analytics>(
      `/api/v1/products/${productId}/analytics?${q}`,
      { accessToken: token },
    )
      .then(setAnalytics)
      .catch(() => setAnalytics(null));
  }, [productId, from, to]);

  useEffect(() => {
    queueMicrotask(() => loadProduct());
  }, [loadProduct]);

  useEffect(() => {
    queueMicrotask(() => loadAnalytics());
  }, [loadAnalytics]);

  async function addImage() {
    const token = getStoredAccessToken();
    if (!token || !newImageUrl.trim()) return;
    try {
      await apiFetch(`/api/v1/products/${productId}/images`, {
        method: "POST",
        accessToken: token,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: newImageUrl.trim() }),
      });
      setNewImageUrl("");
      loadProduct();
    } catch (e: unknown) {
      window.alert(e instanceof Error ? e.message : "Error");
    }
  }

  async function removeImage(imageId: string) {
    if (!window.confirm("¿Quitar esta imagen?")) return;
    const token = getStoredAccessToken();
    if (!token) return;
    try {
      await apiFetch(`/api/v1/products/${productId}/images/${imageId}`, {
        method: "DELETE",
        accessToken: token,
      });
      loadProduct();
    } catch (e: unknown) {
      window.alert(e instanceof Error ? e.message : "Error");
    }
  }

  async function removeProduct() {
    if (!product) return;
    if (!window.confirm(`¿Eliminar "${product.name}" del catálogo?`)) return;
    const token = getStoredAccessToken();
    if (!token) return;
    try {
      await apiFetch(`/api/v1/products/${product.id}`, {
        method: "DELETE",
        accessToken: token,
      });
      router.push("/products");
      router.refresh();
    } catch (e: unknown) {
      window.alert(e instanceof Error ? e.message : "No se pudo eliminar");
    }
  }

  if (loading) {
    return (
      <p className="text-sm text-zinc-500 dark:text-zinc-400">Cargando…</p>
    );
  }

  if (err || !product) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600 dark:text-red-400">
          {err ?? "Producto no encontrado en el alcance actual."}
        </p>
        <Link
          href="/products"
          className="text-sm font-medium text-zinc-900 underline dark:text-zinc-100"
        >
          Volver al listado
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/products"
            className="text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
          >
            ← Productos
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            {product.name}
          </h1>
          <p className="mt-1 font-mono text-sm text-zinc-500">{product.sku}</p>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {formatMoney(product.salePrice)} · {product.measureUnit.label}
            {product.purchasePrice != null && (
              <>
                {" "}
                · Compra {formatMoney(product.purchasePrice)}
              </>
            )}
          </p>
          {product.description ? (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {product.description}
            </p>
          ) : null}
        </div>
        {manage && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium dark:border-zinc-600"
              onClick={() => setEditOpen(true)}
            >
              Editar
            </button>
            <button
              type="button"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
              onClick={() => void removeProduct()}
            >
              Eliminar
            </button>
          </div>
        )}
      </div>

      <section aria-label="Imágenes" className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Imágenes
        </h2>
        <div className="flex flex-wrap gap-3">
          {product.images.map((im) => (
            <div
              key={im.id}
              className="group relative w-36 overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-700"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={im.url}
                alt=""
                className="aspect-square w-full object-cover"
              />
              {manage && (
                <button
                  type="button"
                  className="absolute right-1 top-1 rounded bg-black/60 px-2 py-0.5 text-xs text-white opacity-0 transition group-hover:opacity-100"
                  onClick={() => void removeImage(im.id)}
                >
                  Quitar
                </button>
              )}
            </div>
          ))}
        </div>
        {manage && (
          <div className="flex max-w-xl flex-col gap-2 sm:flex-row sm:items-end">
            <label className="min-w-0 flex-1 text-sm">
              <span className="text-zinc-600 dark:text-zinc-400">
                URL de imagen
              </span>
              <input
                className="mt-1 w-full rounded border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-950"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="https://…"
              />
            </label>
            <button
              type="button"
              className="rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
              onClick={() => void addImage()}
            >
              Añadir
            </button>
          </div>
        )}
      </section>

      <section aria-label="Periodo de análisis" className="flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">Desde</span>
          <input
            type="date"
            className="mt-1 block rounded border border-zinc-300 px-2 py-1.5 dark:border-zinc-600 dark:bg-zinc-950"
            value={from}
            onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
          />
        </label>
        <label className="text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">Hasta</span>
          <input
            type="date"
            className="mt-1 block rounded border border-zinc-300 px-2 py-1.5 dark:border-zinc-600 dark:bg-zinc-950"
            value={to}
            onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
          />
        </label>
        <button
          type="button"
          className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white"
          onClick={() => loadAnalytics()}
        >
          Actualizar métricas
        </button>
      </section>

      {analytics && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-xs font-semibold uppercase text-zinc-500">
                Ingresos (periodo)
              </p>
              <p className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
                {formatMoney(analytics.profitInPeriod.revenue)}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-xs font-semibold uppercase text-zinc-500">
                Margen estimado (periodo)
              </p>
              <p className="mt-1 text-2xl font-semibold text-emerald-700 dark:text-emerald-400">
                {formatMoney(analytics.profitInPeriod.profit)}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Según precio de venta y coste registrado en cada línea de venta.
              </p>
            </div>
          </div>

          <section className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Últimas ventas (líneas)
            </h2>
            <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-zinc-50 dark:bg-zinc-800/50">
                  <tr>
                    <th className="px-3 py-2">Fecha</th>
                    <th className="px-3 py-2">Tienda</th>
                    <th className="px-3 py-2 text-right">Cant.</th>
                    <th className="px-3 py-2 text-right">Importe</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.recentSales.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-3 py-6 text-center text-zinc-500"
                      >
                        Sin ventas en el periodo.
                      </td>
                    </tr>
                  ) : (
                    analytics.recentSales.map((r) => (
                      <tr
                        key={r.lineId}
                        className="border-t border-zinc-100 dark:border-zinc-800"
                      >
                        <td className="px-3 py-2 text-zinc-700 dark:text-zinc-300">
                          {new Date(r.soldAt).toLocaleString("es")}
                        </td>
                        <td className="px-3 py-2">{r.storeName}</td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {r.quantity}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {formatMoney(r.lineRevenue)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Vendedores en el periodo
            </h2>
            <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead className="bg-zinc-50 dark:bg-zinc-800/50">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Nombre</th>
                    <th className="px-3 py-2 text-right">Ventas</th>
                    <th className="px-3 py-2 text-right">Ingresos</th>
                    <th className="px-3 py-2 text-right">Margen</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.sellers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-3 py-6 text-center text-zinc-500"
                      >
                        Sin vendedores asignados en ventas de este producto.
                      </td>
                    </tr>
                  ) : (
                    analytics.sellers.map((s) => (
                      <tr
                        key={s.userId}
                        className="border-t border-zinc-100 dark:border-zinc-800"
                      >
                        <td className="px-3 py-2 text-zinc-500">{s.rank}</td>
                        <td className="px-3 py-2 font-medium">{s.displayName}</td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {s.saleCount}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {formatMoney(s.revenue)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {formatMoney(s.margin)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {editOpen && (
        <EditProductModal
          product={product}
          onClose={() => setEditOpen(false)}
          onSaved={(p) => setProduct(p)}
        />
      )}
    </div>
  );
}

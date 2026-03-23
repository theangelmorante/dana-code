import type { Metadata } from "next";
import { StorePageClient } from "./store-page-client";

export const metadata: Metadata = {
  title: "Tienda",
  description: "Detalle y métricas de la tienda seleccionada",
};

export default function StorePage() {
  return <StorePageClient />;
}

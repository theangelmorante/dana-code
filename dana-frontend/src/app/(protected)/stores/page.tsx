import type { Metadata } from "next";
import { StoresPageClient } from "./stores-page-client";

export const metadata: Metadata = {
  title: "Tiendas",
  description: "Listado y alta de tiendas del negocio",
};

export default function StoresPage() {
  return <StoresPageClient />;
}

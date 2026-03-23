import type { Metadata } from "next";
import { ProductsPageClient } from "./products-page-client";

export const metadata: Metadata = {
  title: "Productos",
  description: "Catálogo por alcance de tienda",
};

export default function ProductsPage() {
  return <ProductsPageClient />;
}

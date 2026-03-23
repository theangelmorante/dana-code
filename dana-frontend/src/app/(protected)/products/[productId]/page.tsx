import type { Metadata } from "next";
import { ProductDetailPageClient } from "./product-detail-page-client";

export const metadata: Metadata = {
  title: "Detalle de producto",
  description: "Ficha, imágenes y ventas del producto",
};

export default function ProductDetailPage() {
  return <ProductDetailPageClient />;
}

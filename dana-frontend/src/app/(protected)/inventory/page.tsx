import type { Metadata } from "next";
import { SectionPlaceholder } from "@/components/placeholders/SectionPlaceholder";

export const metadata: Metadata = {
  title: "Inventario",
  description: "Stock y movimientos",
};

export default function InventoryPage() {
  return (
    <SectionPlaceholder
      title="Inventario"
      description="Pantallas de existencias y movimientos usando /api/v1/inventory. Esta página es el ancla del menú desplegable Operaciones."
    />
  );
}

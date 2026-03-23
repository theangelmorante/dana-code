import type { Metadata } from "next";
import { HomePageClient } from "./home-page-client";

export const metadata: Metadata = {
  title: "Inicio",
  description: "Dashboard del negocio y tienda seleccionados",
};

export default function HomePage() {
  return <HomePageClient />;
}

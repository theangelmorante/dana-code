import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { WorkspaceProvider } from "@/lib/workspace-context";

export const metadata: Metadata = {
  title: {
    template: "%s · DANA",
    default: "DANA",
  },
};

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <WorkspaceProvider>
      <AppShell>{children}</AppShell>
    </WorkspaceProvider>
  );
}

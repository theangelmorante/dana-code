"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { apiFetch } from "@/lib/api-client";
import { commitServerSession, getStoredAccessToken, setSession } from "@/lib/session";
import { getTenantSlugFromHostname } from "@/lib/tenant-host";
import type { WorkspaceResponse } from "@/lib/workspace-types";

type WorkspaceContextValue = {
  workspace: WorkspaceResponse | null;
  loading: boolean;
  refetch: () => void;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [workspace, setWorkspace] = useState<WorkspaceResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    const token = getStoredAccessToken();
    const slug =
      typeof window !== "undefined"
        ? getTenantSlugFromHostname(window.location.hostname)
        : null;
    if (!token || !slug) {
      setWorkspace(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    void apiFetch<WorkspaceResponse>("/api/v1/me/context", { accessToken: token })
      .then(setWorkspace)
      .catch(() => setWorkspace(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    queueMicrotask(() => load());
  }, [load]);

  useEffect(() => {
    const onEvt = () => load();
    window.addEventListener("dana-store-context", onEvt);
    return () => window.removeEventListener("dana-store-context", onEvt);
  }, [load]);

  return (
    <WorkspaceContext.Provider value={{ workspace, loading, refetch: load }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace debe usarse dentro de WorkspaceProvider");
  }
  return ctx;
}

/** Sincroniza negocio activo en localStorage/cookies cuando el contexto trae tenant. */
export function useSyncWorkspaceBusinessId(
  current: WorkspaceResponse["currentTenant"],
) {
  useEffect(() => {
    if (!current) return;
    const token = getStoredAccessToken();
    if (!token) return;
    const bid =
      typeof window !== "undefined"
        ? window.localStorage.getItem("dana_business_id")
        : null;
    if (bid !== current.businessId) {
      setSession(token, current.businessId);
      void commitServerSession(token, current.businessId);
    }
  }, [current]);
}

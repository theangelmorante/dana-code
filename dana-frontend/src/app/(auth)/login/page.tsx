"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { apiFetch, authLogin } from "@/lib/api-client";
import { safeInternalPath } from "@/lib/auth/safe-callback-url";
import {
  commitServerSession,
  setSession,
  syncServerSessionFromStorage,
} from "@/lib/session";
import { getTenantSlugFromHostname } from "@/lib/tenant-host";

type WorkspaceResponse = {
  businesses: { id: string; name: string; slug: string }[];
  currentTenant: { businessId: string } | null;
  isSystemAdmin: boolean;
};

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void (async () => {
      const ok = await syncServerSessionFromStorage();
      if (ok) {
        router.replace(safeInternalPath(searchParams.get("callbackUrl")));
      }
    })();
  }, [router, searchParams]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const tokens = await authLogin(email.trim(), password);
      const slug = getTenantSlugFromHostname(window.location.hostname);
      const ctx = await apiFetch<WorkspaceResponse>("/api/v1/me/context", {
        accessToken: tokens.accessToken,
      });
      const businessId =
        slug && ctx.currentTenant ? ctx.currentTenant.businessId : "";
      setSession(tokens.accessToken, businessId);
      await commitServerSession(tokens.accessToken, businessId);
      if (!slug) {
        router.replace("/select-tenant");
      } else {
        router.replace(safeInternalPath(searchParams.get("callbackUrl")));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4">
      <h1 className="mb-2 text-2xl font-semibold tracking-tight">DANA</h1>
      <p className="mb-6 text-sm text-zinc-600 dark:text-zinc-400">
        Sign in with your email and password. After seeding the dev database, you
        can try Monica&apos;s demo account (see backend seed output) or{" "}
        <Link href="/register" className="underline">
          create an account
        </Link>
        .
      </p>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          <span>Email</span>
          <input
            type="email"
            autoComplete="email"
            required
            className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span>Password</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            minLength={8}
            className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        )}
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-zinc-500">
        No account?{" "}
        <Link href="/register" className="font-medium text-zinc-900 underline dark:text-zinc-100">
          Register
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-[70vh] max-w-md items-center justify-center px-4 text-sm text-zinc-500">
          Loading…
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

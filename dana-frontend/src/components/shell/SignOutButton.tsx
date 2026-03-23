"use client";

import { logoutClient } from "@/lib/session";
import { cn } from "@/lib/cn";

type SignOutButtonProps = {
  collapsed?: boolean;
};

function DoorIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 3h5v18h-5" />
      <path d="M21 12h-6" />
      <path d="M16 8v8" />
    </svg>
  );
}

export function SignOutButton({ collapsed = false }: SignOutButtonProps) {
  const onSignOut = () => {
    void logoutClient().then(() => {
      window.location.href = "/login";
    });
  };

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={onSignOut}
        className="mx-auto flex size-10 items-center justify-center rounded-md border border-zinc-300 text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
        aria-label="Cerrar sesión"
        title="Cerrar sesión"
      >
        <DoorIcon className="size-5" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onSignOut}
      className={cn(
        "flex w-full items-center gap-3 rounded-md border border-zinc-300 px-3 py-2 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-100",
        "dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800",
      )}
    >
      <DoorIcon className="size-[1.125rem] shrink-0 opacity-80" />
      Cerrar sesión
    </button>
  );
}

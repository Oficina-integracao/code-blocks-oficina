"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, LogOut } from "lucide-react";
import type { UserRole } from "@/core/domain/entities/models";
import { createClient } from "@/lib/supabase/client";
import type { Viewer } from "@/lib/session/viewer";

const ROLE_LABEL: Record<UserRole, string> = { ALUNO: "Aluno", ADMIN: "Administrador" };

function useSignOut() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  async function signOut() {
    setIsPending(true);
    await createClient().auth.signOut();
    router.push("/");
    router.refresh();
  }
  return { isPending, signOut };
}

export function UserMenu({ viewer }: { viewer: Viewer }) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { isPending, signOut } = useSignOut();
  const displayName = viewer.name ?? viewer.email;

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Escape" || !isOpen) return;
    event.stopPropagation();
    setIsOpen(false);
    triggerRef.current?.focus();
  }

  function handleBlur(event: React.FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
  }

  return (
    <div className="relative" onKeyDown={handleKeyDown} onBlur={handleBlur}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Conta de ${displayName}`}
        aria-expanded={isOpen}
        aria-controls="user-menu"
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 lg:w-auto"
      >
        <span className="max-w-[12rem] truncate">{displayName}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      <div
        id="user-menu"
        hidden={!isOpen}
        className="mt-1 rounded-xl border border-slate-200 bg-white p-3 shadow-lg lg:absolute lg:right-0 lg:z-20 lg:w-64"
      >
        <p className="truncate text-sm font-semibold text-slate-900">{displayName}</p>
        <p className="truncate text-xs text-slate-500">{viewer.email}</p>
        <p className="mt-2 inline-block rounded-full bg-arduino-light px-2 py-0.5 text-xs font-semibold text-arduino-dark">
          {ROLE_LABEL[viewer.role]}
        </p>
        <button
          type="button"
          onClick={signOut}
          disabled={isPending}
          className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 disabled:opacity-60"
        >
          <LogOut size={16} aria-hidden="true" /> Sair
        </button>
      </div>
    </div>
  );
}

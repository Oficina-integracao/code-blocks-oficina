"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Blocks, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { InstitutionalLogos } from "@/components/layout/institutional-logos";
import { NavLinks } from "@/components/layout/nav-links";
import { UserMenu } from "@/components/layout/user-menu";
import type { Viewer } from "@/lib/session/viewer";

export function Header({ viewer }: { viewer: Viewer | null }) {
  const [isOpen, setIsOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const close = () => setIsOpen(false);

  function handleKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && isOpen) {
      setIsOpen(false);
      toggleRef.current?.focus();
    }
  }

  return (
    <header className="border-b border-slate-200 bg-white" onKeyDown={handleKeyDown}>
      <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-2 sm:px-6 lg:grid-cols-[auto_auto_1fr] lg:gap-x-6">
        <Link
          href="/"
          onClick={close}
          className="flex items-center gap-2.5 justify-self-start rounded-md text-sm font-bold tracking-tight text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 sm:text-base"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-arduino-light text-arduino-dark">
            <Blocks size={20} aria-hidden="true" />
          </span>
          <span>
            Code Blocks <span className="text-arduino-dark">Arduino</span>
          </span>
        </Link>
        <button
          ref={toggleRef}
          type="button"
          aria-label={isOpen ? "Fechar menu" : "Abrir menu"}
          aria-expanded={isOpen}
          aria-controls="main-navigation"
          onClick={() => setIsOpen(!isOpen)}
          className="rounded-lg p-3 text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 lg:hidden"
        >
          {isOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
        <div className="col-span-2 flex justify-center lg:col-span-1 lg:col-start-2 lg:row-start-1">
          <InstitutionalLogos />
        </div>
        <nav
          id="main-navigation"
          aria-label="Navegação principal"
          className={cn(
            "col-span-2 flex-col gap-2 border-t border-slate-100 pt-3 lg:col-span-1 lg:col-start-3 lg:row-start-1 lg:flex lg:flex-row lg:items-center lg:justify-self-end lg:border-0 lg:pt-0",
            isOpen ? "flex" : "hidden",
          )}
        >
          <NavLinks viewer={viewer} pathname={pathname} onNavigate={close} />
          {viewer && <UserMenu viewer={viewer} />}
        </nav>
      </div>
    </header>
  );
}

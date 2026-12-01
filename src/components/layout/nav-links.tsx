"use client";

import React from "react";
import Link from "next/link";
import type { Viewer } from "@/lib/session/viewer";

interface NavLinksProps {
  viewer: Viewer | null;
  pathname: string;
  onNavigate: () => void;
}

const LINK_CLASS =
  "rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 aria-[current=page]:text-arduino-dark";
const CTA_CLASS =
  "rounded-lg bg-arduino-dark px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2";

/** Links visiveis conforme o papel; o acesso real e verificado em cada pagina. */
function linksFor(viewer: Viewer | null) {
  const links = [{ href: "/", label: "Início" }];
  if (viewer) links.push({ href: "/projects", label: "Meus projetos" });
  if (viewer?.role === "ADMIN") links.push({ href: "/admin", label: "Gestão de alunos" });
  return links;
}

export function NavLinks({ viewer, pathname, onNavigate }: NavLinksProps) {
  return (
    <>
      {linksFor(viewer).map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          onClick={onNavigate}
          className={LINK_CLASS}
        >
          {label}
        </Link>
      ))}
      <Link href="/workspace" onClick={onNavigate} className={CTA_CLASS}>
        Acessar Workspace
      </Link>
    </>
  );
}

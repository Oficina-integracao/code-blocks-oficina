import React from "react";
import Link from "next/link";
import { ProjectRequestError } from "@/lib/projects/client";

export default function ProjectFeedback({
  error,
  returnTo = "/projects",
}: {
  error: Error;
  returnTo?: string;
}) {
  const unauthenticated = error instanceof ProjectRequestError && error.status === 401;
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
    >
      <p>{error.message}</p>
      {unauthenticated && (
        <Link
          className="mt-2 inline-block font-semibold underline"
          href={`/login?next=${encodeURIComponent(returnTo)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Entrar em outra aba
        </Link>
      )}
    </div>
  );
}

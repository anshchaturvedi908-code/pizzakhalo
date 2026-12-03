"use client";

import Link from "next/link";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-8 text-center shadow-sm space-y-4">
        <h2 className="text-xl font-black text-zinc-900 dark:text-white">
          Something went wrong
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          We ran into an unexpected issue loading this section. Please try again or return to the homepage.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-tomato px-5 py-2.5 text-xs font-bold text-white hover:bg-tomato-dark transition-colors"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="rounded-full border border-zinc-200 dark:border-zinc-700 px-5 py-2.5 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            Back Home
          </Link>
        </div>
      </div>
    </div>
  );
}

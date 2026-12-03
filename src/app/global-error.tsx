"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-zinc-950 text-white p-6">
        <div className="max-w-md w-full rounded-3xl bg-zinc-900 border border-zinc-800 p-8 text-center space-y-4">
          <h2 className="text-xl font-black">Service Temporarily Unavailable</h2>
          <p className="text-xs text-zinc-400">
            Please refresh the page or try again in a moment.
          </p>
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-red-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-red-700"
          >
            Reload Page
          </button>
        </div>
      </body>
    </html>
  );
}

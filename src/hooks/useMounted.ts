import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/**
 * React 19 / Next.js compliant client-mount hook using useSyncExternalStore.
 * Returns false during SSR / initial hydration and true immediately upon client mount,
 * completely avoiding cascading render warnings and hydration mismatches.
 */
export function useMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}


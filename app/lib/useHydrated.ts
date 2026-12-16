import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

// Browser-only data can be rendered immediately on subsequent client navigations.
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

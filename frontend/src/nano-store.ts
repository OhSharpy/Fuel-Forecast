// Minimal zustand-like store — no external dependency
import { useSyncExternalStore } from "react";

type Setter<T> = (partial: Partial<T> | ((s: T) => Partial<T>)) => void;
type Getter<T> = () => T;
type Creator<T> = (set: Setter<T>, get: Getter<T>) => T;

export function create<T extends object>(creator: Creator<T>) {
  let state: T;
  const listeners = new Set<() => void>();

  const set: Setter<T> = (partial) => {
    const next = typeof partial === "function" ? partial(state) : partial;
    state = { ...state, ...next };
    listeners.forEach((l) => l());
  };
  const get: Getter<T> = () => state;
  state = creator(set, get);

  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };

  function useStore<U>(selector: (s: T) => U): U {
    return useSyncExternalStore(subscribe, () => selector(state), () => selector(state));
  }
  // attach imperative helpers
  (useStore as any).getState = get;
  (useStore as any).setState = set;
  return useStore as typeof useStore & { getState: Getter<T>; setState: Setter<T> };
}

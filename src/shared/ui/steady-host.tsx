import {
  createElement,
  isValidElement,
  memo,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from 'react';
import { sameHandedProps } from './steady-props';

/** The latest element handed for one prop, read by its slot. */
interface ElementStore {
  value: ReactNode;
  shown: ReactNode;
  listeners: Set<() => void>;
  subscribe: (listener: () => void) => () => void;
  get: () => ReactNode;
}

function elementStore(value: ReactNode): ElementStore {
  const store: ElementStore = {
    value,
    shown: value,
    listeners: new Set(),
    subscribe: (listener) => {
      store.listeners.add(listener);
      return () => store.listeners.delete(listener);
    },
    get: () => store.value,
  };
  return store;
}

/** Where the child puts an element prop: it follows the host's latest without the child rendering. */
function SteadySlot({ store }: { store: ElementStore }) {
  return <>{useSyncExternalStore(store.subscribe, store.get)}</>;
}

type AnyFn = (...args: unknown[]) => unknown;

/**
 * A big child that renders when what it is HANDED changes, not every time its host renders
 * (performance.md Rule 10). The host's callbacks reach it as proxies that call the latest closure —
 * so a callback must be an event handler, never read during the child's render to compute what it
 * draws — and an element prop (a table drawn by the host) as a slot that follows the host on its
 * own. What is left is data, compared by `sameHandedProps`.
 */
export function withSteadyProps<P extends object>(Inner: ComponentType<P>): ComponentType<P> {
  const Steady = memo(Inner, (a, b) => sameHandedProps(a as Record<string, unknown>, b as Record<string, unknown>));
  function SteadyHost(props: P) {
    const latest = useRef(props as Record<string, unknown>);
    latest.current = props as Record<string, unknown>;
    const proxies = useRef(new Map<string, AnyFn>());
    const slots = useRef(new Map<string, { store: ElementStore; element: ReactNode }>());
    const handed: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(props)) {
      if (typeof value === 'function') {
        let proxy = proxies.current.get(key);
        if (!proxy) {
          proxy = (...args) => {
            const fn = latest.current[key];
            return typeof fn === 'function' ? (fn as AnyFn)(...args) : undefined;
          };
          proxies.current.set(key, proxy);
        }
        handed[key] = proxy;
      } else if (isValidElement(value)) {
        let slot = slots.current.get(key);
        if (!slot) {
          const store = elementStore(value);
          slot = { store, element: <SteadySlot store={store} /> };
          slots.current.set(key, slot);
        }
        // Read by a slot the child renders in this same pass; the others hear it after the commit.
        slot.store.value = value;
        handed[key] = slot.element;
      } else {
        handed[key] = value;
      }
    }
    useLayoutEffect(() => {
      for (const { store } of slots.current.values()) {
        if (store.shown === store.value) continue;
        store.shown = store.value;
        for (const listener of store.listeners) listener();
      }
    });
    return createElement(Steady as unknown as ComponentType<Record<string, unknown>>, handed);
  }
  SteadyHost.displayName = `Steady(${Inner.displayName ?? Inner.name})`;
  return SteadyHost;
}

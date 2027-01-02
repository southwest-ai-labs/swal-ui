// Node 25+ exposes a broken global `localStorage` getter unless `--localstorage-file` is passed,
// which shadows jsdom's Storage in Vitest DOM tests. Provide a clean in-memory Storage fallback
// shared between `globalThis` and `window` whenever the runtime storage is missing or unusable.

function createMemoryStorage() {
  const store = new Map();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key) {
      const k = String(key);
      return store.has(k) ? store.get(k) : null;
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key) {
      store.delete(String(key));
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
  };
}

function isUsableStorage(candidate) {
  return (
    candidate != null &&
    typeof candidate.getItem === 'function' &&
    typeof candidate.setItem === 'function' &&
    typeof candidate.removeItem === 'function' &&
    typeof candidate.clear === 'function'
  );
}

function ensureStorage(propName) {
  let current;
  try {
    current = globalThis[propName];
  } catch {
    current = undefined;
  }
  if (isUsableStorage(current)) return;

  const fallback = createMemoryStorage();
  Object.defineProperty(globalThis, propName, {
    configurable: true,
    writable: true,
    value: fallback,
  });
  if (typeof window !== 'undefined' && window !== globalThis) {
    Object.defineProperty(window, propName, {
      configurable: true,
      writable: true,
      value: fallback,
    });
  }
}

ensureStorage('localStorage');
ensureStorage('sessionStorage');

// Preferences saved locally (panel sizes, collapsed panels, last destination). Never leaves the device.
export interface Preferences {
  navWidth: number;
  inspectorWidth: number;
  navCollapsed: boolean;
  inspectorCollapsed: boolean;
  lastRoute: string | null;
}
export const PREFS_KEY = "bh-core.workspace.v1";
export const DEFAULT_PREFS: Preferences = { navWidth: 224, inspectorWidth: 368, navCollapsed: false, inspectorCollapsed: false, lastRoute: null };
export const LIMITS = { nav: [168, 320], inspector: [280, 560] } as const;

export const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, Math.round(v)));

export interface PrefStore {
  get(): Preferences;
  set(patch: Partial<Preferences>): Preferences;
  reset(): Preferences;
}

/** Reads and writes preferences in a Storage. Bad or missing data falls back to the defaults. */
export function createPrefStore(storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null): PrefStore {
  const read = (): Preferences => {
    try {
      const raw = storage?.getItem(PREFS_KEY);
      const p = raw ? (JSON.parse(raw) as Partial<Preferences>) : {};
      return {
        navWidth: typeof p.navWidth === "number" ? clamp(p.navWidth, LIMITS.nav) : DEFAULT_PREFS.navWidth,
        inspectorWidth: typeof p.inspectorWidth === "number" ? clamp(p.inspectorWidth, LIMITS.inspector) : DEFAULT_PREFS.inspectorWidth,
        navCollapsed: p.navCollapsed === true,
        inspectorCollapsed: p.inspectorCollapsed === true,
        lastRoute: typeof p.lastRoute === "string" && p.lastRoute.startsWith("/") ? p.lastRoute : null,
      };
    } catch {
      return { ...DEFAULT_PREFS };
    }
  };
  let current = read();
  const write = () => {
    try {
      storage?.setItem(PREFS_KEY, JSON.stringify(current));
    } catch {
      /* storage full or blocked: preferences stay in memory for this session */
    }
  };
  return {
    get: () => ({ ...current }),
    set(patch) {
      current = { ...current, ...patch };
      current.navWidth = clamp(current.navWidth, LIMITS.nav);
      current.inspectorWidth = clamp(current.inspectorWidth, LIMITS.inspector);
      write();
      return { ...current };
    },
    reset() {
      current = { ...DEFAULT_PREFS };
      try { storage?.removeItem(PREFS_KEY); } catch { /* ignore */ }
      return { ...current };
    },
  };
}

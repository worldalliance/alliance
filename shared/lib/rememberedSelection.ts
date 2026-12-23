const inMemory = new Map<string, string>();

/** Selections kept while the tab, or on mobile the app, stays open. */
export const rememberedSelection = {
  get: (name: string): string | null =>
    typeof sessionStorage === "undefined"
      ? (inMemory.get(name) ?? null)
      : sessionStorage.getItem(name),
  set: (name: string, key: string) => {
    if (typeof sessionStorage === "undefined") inMemory.set(name, key);
    else sessionStorage.setItem(name, key);
  },
};

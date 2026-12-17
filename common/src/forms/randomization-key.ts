export type RandomizationKeyArgs = {
  formId: number;
  activeUserKey: string | null | undefined;
  persistKey?: string | number | null;
};

/**
 * Seed for per-user randomization. Keyed on the acting user where there is one
 * so a member sees a stable order across devices, and on the persist key
 * otherwise so an anonymous draft stays stable across a reload.
 */
export function formRandomizationKey(args: RandomizationKeyArgs): string {
  const { formId, activeUserKey, persistKey } = args;
  const base = `form:${formId}`;
  if (activeUserKey) {
    return `${base}:user:${activeUserKey}`;
  }
  if (persistKey !== undefined && persistKey !== null && persistKey !== "") {
    return `${base}:persist:${String(persistKey)}`;
  }
  return base;
}

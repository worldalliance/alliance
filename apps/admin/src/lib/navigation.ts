import { sameSitePath } from "@alliance/sharedweb/lib/sameSitePath";

export type ReturnToState = { returnTo: string };

export type SnapshotMigrationTarget = {
  formId: number;
  name: string;
};

export function getReturnTo(state: unknown, fallback: string): string {
  return typeof state === "object" &&
    state !== null &&
    "returnTo" in state &&
    typeof state.returnTo === "string"
    ? sameSitePath(state.returnTo, fallback)
    : fallback;
}

export function getDirectSnapshotTarget(params: {
  targets?: SnapshotMigrationTarget[];
  selectedFormId?: number | null;
}): SnapshotMigrationTarget | null {
  const { targets, selectedFormId } = params;
  if (!targets || targets.length === 0) return null;
  if (targets.length === 1) return targets[0];
  if (selectedFormId == null) return null;
  return targets.find((target) => target.formId === selectedFormId) ?? null;
}

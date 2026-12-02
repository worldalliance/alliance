import { FormResponse } from "src/tasks/entities/formresponse.entity";
import type { Repository } from "typeorm";
import type { ActionFormAssignment } from "./entities/action-form-assignment.entity";
import { ActionFormVariant } from "./entities/action-form-variant.entity";
import type { Action } from "./entities/action.entity";

export interface VariantStats {
  variantId: number | null;
  name: string;
  formId: number | null;
  splitValue: number | null;
  assigned: number;
  submitted: number;
}

export async function variantStats(
  assignmentRepo: Repository<ActionFormAssignment>,
  params: { action: Action; variants: ActionFormVariant[] },
): Promise<VariantStats[]> {
  const { action, variants } = params;
  const actionId = action.id;
  const assignmentCounts = (await assignmentRepo
    .createQueryBuilder("a")
    .select("a.variantId", "variantId")
    .addSelect("COUNT(*)::int", "count")
    .where("a.actionId = :actionId", { actionId })
    .groupBy("a.variantId")
    .getRawMany()) as { variantId: number | null; count: number }[];
  const assignedByVariant = new Map<number | null, number>();
  for (const row of assignmentCounts) {
    assignedByVariant.set(row.variantId ?? null, row.count);
  }

  const submittedRaw = (await assignmentRepo
    .createQueryBuilder("a")
    .leftJoin(ActionFormVariant, "v", "v.id = a.variantId")
    .innerJoin(
      FormResponse,
      "r",
      'r."userId" = a."userId" AND r."formId" = COALESCE(v."formId", :defaultFormId)',
      { defaultFormId: action.taskFormId ?? -1 },
    )
    .select("a.variantId", "variantId")
    .addSelect("COUNT(*)::int", "count")
    .where("a.actionId = :actionId", { actionId })
    .groupBy("a.variantId")
    .getRawMany()) as { variantId: number | null; count: number }[];
  const submittedByVariant = new Map<number | null, number>();
  for (const row of submittedRaw) {
    submittedByVariant.set(row.variantId ?? null, row.count);
  }

  const stats: VariantStats[] = [];
  stats.push({
    variantId: null,
    name: "Default",
    formId: action.taskFormId,
    splitValue: null,
    assigned: assignedByVariant.get(null) ?? 0,
    submitted: submittedByVariant.get(null) ?? 0,
  });
  for (const v of variants) {
    stats.push({
      variantId: v.id,
      name: v.name,
      formId: v.formId,
      splitValue: v.splitValue,
      assigned: assignedByVariant.get(v.id) ?? 0,
      submitted: submittedByVariant.get(v.id) ?? 0,
    });
  }
  return stats;
}

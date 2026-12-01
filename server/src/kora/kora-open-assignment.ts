import { type FindOptionsWhere, IsNull, MoreThan } from "typeorm";
import type { KoraAssignment } from "./entities/kora-assignment.entity";

/** Conditions for an assignment that is unfinished and not yet closed. */
export function openAssignment(
  where: FindOptionsWhere<KoraAssignment>,
): FindOptionsWhere<KoraAssignment>[] {
  const open = { ...where, completedAt: IsNull() };
  return [
    { ...open, closesAt: IsNull() },
    { ...open, closesAt: MoreThan(new Date()) },
  ];
}

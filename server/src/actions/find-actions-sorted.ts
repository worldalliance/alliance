import type { Relations } from "src/utils/Repository";
import { In, type Repository } from "typeorm";
import { ActionStatus } from "./entities/action-event.entity";
import {
  Action,
  parseAction,
  type ParsedAction,
} from "./entities/action.entity";

export type SortedActionRelations = Omit<
  Relations<Action>,
  "usersCompleted" | "status"
>;

export async function findActionsSorted(
  repository: Repository<Action>,
  params: { relations?: SortedActionRelations; limit?: number },
): Promise<ParsedAction[]> {
  const { relations, limit } = params;
  // Sort by:
  // 1. Soonest upcoming event (sooner first)
  // 2. Latest past member action event (later first)
  // 3. Priority (higher priority first)

  const qb = repository
    .createQueryBuilder("a")
    .select("a.id", "id")
    .leftJoin("a.events", "e")
    .addSelect(
      `
    MIN(CASE WHEN e.date > NOW() THEN e.date END)
  `,
      "soonest_future_event_date",
    )
    .addSelect(
      `
    MAX(CASE
      WHEN e.newStatus = :memberAction THEN e.date
    END)
  `,
      "latest_memberaction_event_date",
    )
    .setParameter("memberAction", ActionStatus.MemberAction)
    .groupBy("a.id")
    .orderBy(
      "CASE WHEN MIN(CASE WHEN e.date > NOW() THEN e.date END) IS NULL THEN 1 ELSE 0 END",
      "ASC",
    ) // actions with future events first
    .addOrderBy("soonest_future_event_date", "ASC") // earliest future event first
    .addOrderBy(
      "CASE WHEN MAX(CASE WHEN e.newStatus = :memberAction THEN e.date END) IS NULL THEN 1 ELSE 0 END",
      "ASC",
    ) // actions with past member-action events next
    .addOrderBy("latest_memberaction_event_date", "DESC") // latest member-action event first
    .addOrderBy("a.priority", "ASC"); // higher priority first

  if (limit) {
    qb.limit(limit);
  }
  const actionIds = (await qb.getRawMany<{ id: number }>()).map(
    (row) => row.id,
  );

  if (actionIds.length === 0) {
    return [];
  }

  const actionsWithRelations = await repository.find({
    where: { id: In(actionIds) },
    relations,
    relationLoadStrategy: "query",
  });

  const actionMap = new Map(actionsWithRelations.map((a) => [a.id, a]));
  return actionIds.map((id) => parseAction(actionMap.get(id)!));
}

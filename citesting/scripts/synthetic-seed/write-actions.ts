import type { SQL } from "bun";
import { Phase, suites } from "./actions";
import {
  actions,
  day,
  ONBOARDING_ACTION_IDS,
  Outcome,
  outcomes,
  slugify,
  taskForm,
  updateSchema,
} from "./build";
import { insert, KEPT_ACTION_IDS, type Row } from "./database";
import { byRole, FIRST_MEMBER_ID, members, Role } from "./members";

export type WrittenUpdate = {
  id: number;
  title: string;
  date: Date;
  actionId: number;
};

export async function writeActions(tx: SQL): Promise<WrittenUpdate[]> {
  await insert(
    tx,
    "action_suite",
    suites.map((s) => ({
      id: s.id,
      name: s.name,
      createdAt: day(-42),
      updatedAt: day(-42),
    })),
  );
  const events: Row[] = [];
  const updates: (WrittenUpdate & Row)[] = [];
  let eventId = 1000;
  for (const [n, action] of actions.entries()) {
    const form = taskForm(action);
    const formId = 1000 + n;
    await insert(tx, "form_snapshot", [
      { id: formId, schema: form.schema, hash: form.hash },
    ]);
    await insert(tx, "form", [
      { id: formId, title: action.name, formSnapshotId: formId, slug: "v1" },
    ]);
    await insert(tx, "form_snapshot_history", [
      { formId, formSnapshotId: formId },
    ]);
    await insert(tx, "action", [
      {
        id: action.id,
        name: action.name,
        body: action.body,
        shortDescription: action.shortDescription,
        slug: slugify(action.name),
        taskFormId: formId,
        suiteId: action.suiteId,
        timeEstimate: action.timeEstimate,
        visibilityMode: "public",
        cohortExpression: { type: "AllMembers" },
        usersJoined: action.phase === Phase.Upcoming ? 0 : members.length,
        createdAt: day(action.startDay - 8),
        updatedAt: day(action.startDay - 8),
      },
    ]);
    const start = action.startDay;
    const timeline: [string, string, number][] = [
      ["Planned", "planned", start - 7],
      ["Members taking action", "member_action", start],
      ["Pending office action", "office_action", start + 7],
    ];
    if (action.phase === Phase.Done) {
      timeline.push(["Action completed", "completed", start + 9]);
    }
    for (const [title, newStatus, when] of timeline) {
      events.push({
        id: eventId++,
        title,
        description: "",
        date: day(when, 17),
        actionId: action.id,
        newStatus,
        suiteManaged: false,
      });
    }
    if (action.update) {
      const schema = updateSchema(action.update.paragraphs, action.id);
      const updateSnapshotId = 2000 + n;
      await insert(tx, "form_snapshot", [
        { id: updateSnapshotId, schema: schema.schema, hash: schema.hash },
      ]);
      updates.push({
        id: 100 + n,
        title: action.update.title,
        date: day(start + 9, 18),
        visibleAt: day(start + 9, 18),
        notifiedAt: day(start + 9, 18),
        notifyType: "all_members",
        actionId: action.id,
        associatedEventId: eventId - 1,
        shortNotifString: action.update.summary,
        schemaSnapshotId: updateSnapshotId,
      });
    }
  }
  await insert(tx, "action_event", events);
  await insert(tx, "action_update", updates);
  await insert(
    tx,
    "action_update_snapshot_history",
    updates.map((u) => ({
      actionUpdateId: u.id,
      schemaSnapshotId: u.schemaSnapshotId,
    })),
  );
  const admins = byRole(Role.Admin);
  await insert(
    tx,
    "action_authors_user",
    [...KEPT_ACTION_IDS, ...actions.map((a) => a.id)].map((actionId, n) => ({
      actionId,
      userId: admins[n % admins.length].id,
    })),
  );

  await writeParticipation(tx);
  return updates;
}

async function writeParticipation(tx: SQL) {
  const startOf = new Map(actions.map((a) => [a.id, a.startDay]));
  await insert(
    tx,
    "action_activity",
    outcomes().map(({ member, actionId, outcome }) => {
      const signedDay = -59 + ((member.id - FIRST_MEMBER_ID) % 15);
      const start = startOf.get(actionId) ?? signedDay;
      const withdrawn = outcome === Outcome.Withdrawn;
      return {
        actionId,
        userId: member.id,
        type: outcome,
        source: "user",
        createdAt: day(
          Math.min(start + 1 + (member.id % 5), -1),
          10 + ((member.id * 7 + actionId) % 9),
        ),
        declineReason: withdrawn ? "Away for most of this week." : null,
        isMoral: withdrawn ? false : null,
        outOfTime: withdrawn ? true : null,
      };
    }),
  );
  await tx.unsafe(
    `UPDATE action a SET "usersCompleted" = (SELECT count(*) FROM action_activity v WHERE v."actionId" = a.id AND v.type = 'user_completed')`,
  );
  await tx.unsafe(
    `UPDATE action SET "usersJoined" = $1 WHERE id = ANY($2::int[])`,
    [members.length, `{${ONBOARDING_ACTION_IDS.join(",")}}`],
  );
}

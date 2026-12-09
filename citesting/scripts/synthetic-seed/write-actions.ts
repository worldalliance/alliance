import type { SQL } from "bun";
import { Phase, suites } from "./actions";
import {
  actions,
  day,
  ONBOARDING_ACTION_IDS,
  participation,
  slugify,
  Status,
  taskForm,
  updateSchema,
} from "./build";
import { insert, KEPT_ACTION_IDS, type Row } from "./database";
import { byRole, Role } from "./members";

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
        createdAt: day(action.startDay - 8),
        updatedAt: day(action.startDay - 8),
      },
    ]);
    const start = action.startDay;
    const timeline: [string, string, number][] = [
      ["Planned", "planned", start - 7],
      ["Members taking action", "member_action", start],
    ];
    if (action.phase === Phase.Done) {
      timeline.push(
        ["Pending office action", "office_action", start + 7],
        ["Action completed", "completed", start + 9],
      );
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
  const startOf = new Map<number, number>([
    ...actions.map((a) => [a.id, a.startDay] as const),
    ...ONBOARDING_ACTION_IDS.map((id) => [id, -55] as const),
  ]);
  const rows = participation();
  await insert(
    tx,
    "user_action",
    rows.map(({ member, actionId, status }) => {
      const start = Math.max(
        startOf.get(actionId) ?? 0,
        -58 + ((member.id * 7) % 12),
      );
      const committed = day(start, 10 + (member.id % 9));
      return {
        userId: member.id,
        actionId,
        status,
        createdAt: committed,
        updatedAt: committed,
        dateCommitted: status === Status.Declined ? null : committed,
        dateCompleted:
          status === Status.Completed
            ? day(Math.min(start + 1 + (member.id % 4), -1), 12)
            : null,
      };
    }),
  );
  await tx.unsafe(`UPDATE action a SET
    "usersJoined" = (SELECT count(*) FROM user_action u WHERE u."actionId" = a.id AND u.status IN ('joined', 'completed')),
    "usersCompleted" = (SELECT count(*) FROM user_action u WHERE u."actionId" = a.id AND u.status = 'completed')`);
  await insert(
    tx,
    "action_activity",
    rows
      .filter(
        (r, n) =>
          r.status === Status.Completed &&
          !ONBOARDING_ACTION_IDS.includes(r.actionId) &&
          n % 4 === 0,
      )
      .map(({ member, actionId }) => ({
        actionId,
        userId: member.id,
        type: "user_completed",
        source: "user",
        createdAt: day((startOf.get(actionId) ?? 0) + 2, member.id % 20),
      })),
  );
}

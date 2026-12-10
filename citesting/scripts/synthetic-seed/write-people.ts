import type { SQL } from "bun";
import { communities, day, members, signedDay } from "./build";
import { insert } from "./database";
import { byRole, Role } from "./members";

// The seed's existing hash, of citesting/src/test-user.ts's default password.
const PASSWORD_HASH =
  "$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O";

const joinedAt = (memberIndex: number) =>
  day(-60 + (memberIndex % 15), 9 + (memberIndex % 8));

export async function writePeople(tx: SQL) {
  await insert(
    tx,
    "user",
    members.map((m, i) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      password: PASSWORD_HASH,
      profileDescription: m.bio,
      admin: m.role === Role.Admin,
      staff: m.role === Role.Admin,
      emailVerified: true,
      over18: true,
      phoneConfirmationRequired: false,
      timeZone: "America/Los_Angeles",
      preferredReminderTime: "12:00:00",
      emailByDefault: false,
      pushByDefault: false,
      referralCode: `seed${m.id}`,
      createdAt: joinedAt(i),
      updatedAt: joinedAt(i),
    })),
  );
  await tx.unsafe(`INSERT INTO notification_preference ("userId", kind, channel, enabled, source)
    SELECT u.id, p.kind, p.channel, p.enabled, p.source FROM "user" u CROSS JOIN pref_template p`);
  await insert(
    tx,
    "contract_event",
    members.map((m) => ({
      type: "signed",
      date: day(signedDay(m)),
      userId: m.id,
      contractId: 1,
      automatic: false,
      viaTaskForm: false,
    })),
  );

  const admins = byRole(Role.Admin);
  await insert(tx, "group_users_user", [
    ...admins.map((m) => ({ groupId: 1, userId: m.id })),
    ...[...admins, ...byRole(Role.Leader)].map((m) => ({
      groupId: 2,
      userId: m.id,
    })),
    ...members.map((m) => ({ groupId: 3, userId: m.id })),
  ]);
  await tx.unsafe(
    `UPDATE "group" SET description = 'Every member' WHERE id = 3`,
  );
  await insert(
    tx,
    "community",
    communities.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
    })),
  );
  await insert(
    tx,
    "community_leaders_user",
    communities.map((c) => ({ communityId: c.id, userId: c.leader.id })),
  );
  await insert(
    tx,
    "community_users_user",
    communities.flatMap((c) =>
      [c.leader, ...c.members].map((m) => ({
        communityId: c.id,
        userId: m.id,
      })),
    ),
  );
  await tx.unsafe(
    `INSERT INTO tag_users_user ("userId", "tagId") SELECT u, t.id FROM tag t, unnest($1::int[]) u`,
    ["{120,133,141}"],
  );
}

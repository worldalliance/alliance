// Turns the synthetic content in members.ts, actions.ts and forum.ts into rows,
// with deterministic randomness so a rerun gives the same seed.
import { createHash } from "crypto";
import stableStringify from "json-stable-stringify";
import { displayOnlySchema } from "../../../common/src/forms/display-only-schema";
import { formSchema } from "../../../common/src/forms/form-schema";
import { actions, type Field, Phase, type SeedAction } from "./actions";
import { posts } from "./forum";
import { members, Role, type SeedMember } from "./members";

export const REFERENCE = new Date("2026-02-10T18:00:00Z");
export const ONBOARDING_ACTION_IDS = [9, 10, 11, 72];

export const day = (offset: number, hour = 0) =>
  new Date(REFERENCE.getTime() + (offset * 24 + hour) * 3_600_000);

// mulberry32
export function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const hashSchema = (schema: unknown) =>
  createHash("sha256")
    .update(stableStringify(schema) ?? "")
    .digest("hex");

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

function fieldBlock(field: Field, id: string) {
  switch (field.kind) {
    case "text":
      return { id, kind: "text", text: field.text, type: "display" };
    case "header":
      return {
        id,
        kind: "header",
        text: field.text,
        type: "display",
        level: 4,
      };
    case "checkbox":
      return {
        id,
        kind: "checkbox",
        type: "input",
        label: field.label,
        required: true,
      };
    case "radio":
      return {
        id,
        kind: "radio",
        type: "input",
        label: field.label,
        options: field.options.map((label) => ({
          label,
          value: slugify(label),
        })),
        required: true,
      };
    case "textarea":
      return {
        id,
        kind: "textarea",
        rows: 3,
        type: "input",
        label: field.label,
        required: false,
      };
    case "number":
      return {
        id,
        kind: "number",
        type: "input",
        label: field.label,
        required: false,
      };
    default:
      throw new Error(`unknown field kind: ${field satisfies never}`);
  }
}

export function taskForm(action: SeedAction) {
  const schema = formSchema.parse({
    pages: [
      {
        id: "page-1",
        title: "Page 1",
        fields: action.fields.map((field, n) =>
          fieldBlock(
            field,
            `${field.kind === "text" || field.kind === "header" ? "block" : "field"}-${action.id}-${n}`,
          ),
        ),
      },
    ],
    outputViews: [],
  });
  return { schema, hash: hashSchema(schema) };
}

export function updateSchema(paragraphs: string[], actionId: number) {
  const schema = displayOnlySchema.parse({
    blocks: paragraphs.map((text, n) => ({
      id: `block-update-${actionId}-${n}`,
      kind: "text",
      text,
      type: "display",
    })),
  });
  return { schema, hash: hashSchema(schema) };
}

export enum Status {
  Completed = "completed",
  Joined = "joined",
  Declined = "declined",
}

/** Each member's status on each action; no entry means they never joined. */
export function participation(): {
  member: SeedMember;
  actionId: number;
  status: Status;
}[] {
  const random = rng(20260210);
  const odds: Record<Phase, [number, number, number]> = {
    // completed, joined, declined; the rest never joined
    [Phase.Done]: [0.72, 0.1, 0.05],
    [Phase.Open]: [0.38, 0.3, 0.05],
    [Phase.Upcoming]: [0, 0, 0],
  };
  return members.flatMap((member) => [
    ...ONBOARDING_ACTION_IDS.map((actionId) => ({
      member,
      actionId,
      status: Status.Completed,
    })),
    ...actions.flatMap((action) => {
      const [completed, joined, declined] = odds[action.phase];
      const roll = random();
      const status =
        roll < completed
          ? Status.Completed
          : roll < completed + joined
            ? Status.Joined
            : roll < completed + joined + declined
              ? Status.Declined
              : undefined;
      return status ? [{ member, actionId: action.id, status }] : [];
    }),
  ]);
}

export function friendships() {
  const random = rng(7);
  const seen = new Set<string>();
  const result: {
    requester: SeedMember;
    addressee: SeedMember;
    accepted: boolean;
  }[] = [];
  while (result.length < 46) {
    const a = members[Math.floor(random() * members.length)];
    const b = members[Math.floor(random() * members.length)];
    const key = [a.id, b.id].sort().join("-");
    if (a.id === b.id || seen.has(key)) continue;
    seen.add(key);
    result.push({ requester: a, addressee: b, accepted: result.length >= 6 });
  }
  return result;
}

export const communities = ["A", "B", "C", "D", "E"].map((letter, n) => {
  const leader = members.filter((m) => m.role === Role.Leader)[n];
  return {
    id: n + 1,
    name: `Community ${letter}`,
    description: `Members who work on actions together, led by ${leader.name}.`,
    leader,
    members: members.filter(
      (m, index) => m.role === Role.Member && index % 5 === n,
    ),
  };
});

export { actions, members, posts };

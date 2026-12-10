import { expect, test } from "bun:test";
import { readFileSync } from "fs";
import path from "path";
import { mobileScreenshotTargets } from "./mobile-screenshot-targets";
import { DEFAULT_TEST_USER_EMAIL } from "./test-user";

const seed = readFileSync(
  path.resolve(__dirname, "../fixtures/seed_dataonly.sql"),
  "utf8",
);

function seedRows(table: string): Record<string, string>[] {
  const copy = new RegExp(
    `^COPY public\\."?${table}"? \\((.*)\\) FROM stdin;\\n([\\s\\S]*?)^\\\\\\.$`,
    "m",
  ).exec(seed);
  if (!copy) throw new Error(`the seed has no ${table} rows`);
  const columns = copy[1].split(", ").map((name) => name.replaceAll('"', ""));
  return copy[2]
    .trimEnd()
    .split("\n")
    .map((line) => {
      const values = line.split("\t");
      return Object.fromEntries(columns.map((name, i) => [name, values[i]]));
    });
}

test("the default test user is a seeded admin", () => {
  const user = seedRows("user").find(
    ({ email }) => email === DEFAULT_TEST_USER_EMAIL,
  );
  expect(user?.admin).toBe("t");
});

test("no seeded user is held at the onboarding phone step", () => {
  expect(
    seedRows("user").filter((user) => user.phoneConfirmationRequired !== "f"),
  ).toEqual([]);
});

test("screenshot links open rows the seed holds", () => {
  const ids = (table: string) => seedRows(table).map(({ id }) => id);
  const linked = (prefix: string) =>
    mobileScreenshotTargets.flatMap(
      ({ deepLink }) => deepLink.split(`alliance://${prefix}/`)[1] ?? [],
    );

  expect(linked("actions").length).toBeGreaterThan(0);
  expect(linked("forum/post").length).toBeGreaterThan(0);
  expect(ids("action")).toEqual(expect.arrayContaining(linked("actions")));
  expect(ids("post")).toEqual(expect.arrayContaining(linked("forum/post")));
});

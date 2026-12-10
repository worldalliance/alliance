import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { z } from "zod";
import { setEnv } from "../../common/src/set-env";
import { createGitHub, type GitHub } from "./github";

const TOKEN = "synthetic-token";

let dir: string;
let github: GitHub;
let savedPath: string | undefined;

/** Puts a `gh` first on PATH that records its arguments and stdin and runs `script`. */
function stubGh(script: string): void {
  const bin = path.join(dir, "bin");
  mkdirSync(bin, { recursive: true });
  const file = path.join(bin, "gh");
  writeFileSync(
    file,
    `#!/bin/sh\necho "$@" >> "${dir}/args"\ncat > "${dir}/stdin"\n${script}\n`,
  );
  chmodSync(file, 0o755);
}

function stubGhReply(reply: unknown): void {
  const file = path.join(dir, "reply.json");
  writeFileSync(file, JSON.stringify(reply));
  stubGh(`cat "${file}"`);
}

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "review-watcher-github-"));
  savedPath = process.env.PATH;
  process.env.PATH = `${path.join(dir, "bin")}:${savedPath}`;
  github = createGitHub({ token: TOKEN, cwd: dir, secrets: [TOKEN] });
});

afterEach(() => {
  setEnv("PATH", savedPath);
  rmSync(dir, { recursive: true, force: true });
});

test("comments never carry the token", async () => {
  stubGhReply({ id: 7 });
  expect(await github.comment(1, `the token is ${TOKEN}`)).toBe(7);
  const sent = readFileSync(path.join(dir, "stdin"), "utf8");
  expect(sent).not.toContain(TOKEN);
  expect(sent).toContain("[redacted]");
});

test("the watcher's own comments aren't answers, even from the same account", async () => {
  stubGhReply({ id: 1 });
  await github.comment(1, "Which copy?");
  const own = z
    .object({ body: z.string() })
    .parse(JSON.parse(readFileSync(path.join(dir, "stdin"), "utf8")));
  const user = { login: "owner" };
  const pages = [
    [
      { id: 1, body: "before", user },
      { id: 2, body: own.body, user },
    ],
    [{ id: 3, body: "The short one", user }],
  ];
  stubGhReply(pages);
  expect(await github.repliesAfter(1, 1)).toEqual([
    { by: "owner", body: "The short one" },
  ]);
});

describe("canWrite", () => {
  test.each([
    ["admin", true],
    ["write", true],
    ["read", false],
    ["none", false],
  ])("%s access: %p", async (permission, expected) => {
    stubGh(`echo ${permission}`);
    expect(await github.canWrite("someone")).toBe(expected);
  });

  test("an app has none", async () => {
    stubGh(`echo 'gh: Not Found (HTTP 404)' >&2; exit 1`);
    expect(await github.canWrite("some-app[bot]")).toBe(false);
  });

  test("an outage is an error, not a refusal", () => {
    stubGh(`echo 'gh: Bad Gateway (HTTP 502)' >&2; exit 1`);
    expect(github.canWrite("someone")).rejects.toThrow("502");
  });
});

test("labelRequest finds who added the label last", async () => {
  const event = (login: string, name: string, at: string) => ({
    event: "labeled",
    created_at: at,
    actor: { login },
    label: { name },
  });
  const pages = [
    [event("first", "review", "1"), event("second", "review", "2")],
    [event("other", "bug", "3"), { event: "unlabeled", created_at: "4" }],
  ];
  stubGhReply(pages);
  expect(await github.labelRequest(1, ["review"])).toEqual({
    by: "second",
    at: "2",
  });
});

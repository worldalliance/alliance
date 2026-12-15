import { afterEach, beforeEach, expect, test } from "bun:test";
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "thursday-shift-"));
  writeFileSync(
    join(dir, "ssh"),
    `#!/usr/bin/env bash
printf '%s\\n' "$1" > "$STATE/host"
printf '%s' "$2" > "$STATE/command"
cat > "$STATE/stdin"`,
  );
  chmodSync(join(dir, "ssh"), 0o755);
});

afterEach(() => {
  rmSync(dir, { recursive: true });
});

const run = (args: string[]) =>
  Bun.spawnSync(
    ["bash", join(import.meta.dir, "thursday_shift_dates.sh"), ...args],
    {
      env: { PATH: `${dir}:${process.env.PATH}`, STATE: dir },
      stdin: "ignore",
    },
  );
const read = (name: string) => readFileSync(join(dir, name), "utf8");

test.each(["5", "-30"])(
  "shifts by %p days through the thursday host",
  (days) => {
    expect(run([days]).exitCode).toBe(0);
    expect(read("host")).toBe("thursday\n");
    expect(read("command")).toEndWith(` _ ${days}`);
    expect(read("command")).toContain("pm2 stop nest-app");
    const stdin = read("stdin");
    expect(stdin).toContain(`SET LOCAL alliance.shift_by = '${days} days';`);
    expect(stdin).toContain("spent_token");
    expect(stdin).toEndWith(
      readFileSync(
        join(import.meta.dir, "../citesting/src/shift-timestamps.sql"),
        "utf8",
      ),
    );
  },
);

test.each([[[]], [["0"]], [["1.5"]], [["5 days"]], [["1; rm -rf ~"]]])(
  "refuses %p before SSHing",
  (args) => {
    expect(run(args).exitCode).toBe(2);
    expect(existsSync(join(dir, "host"))).toBe(false);
  },
);

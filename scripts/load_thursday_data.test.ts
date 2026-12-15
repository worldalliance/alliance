import { afterEach, beforeEach, expect, test } from "bun:test";
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

let home: string;

const stub = (path: string, body: string) => {
  writeFileSync(path, `#!/usr/bin/env bash\n${body}\n`);
  chmodSync(path, 0o755);
};

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), "load-thursday-"));
  for (const dir of ["bin", "scripts", "state"]) mkdirSync(join(home, dir));
  copyFileSync(
    join(import.meta.dir, "load_thursday_data.sh"),
    join(home, "scripts", "load_thursday_data.sh"),
  );
  stub(
    join(home, "bin", "ssh"),
    `printf '%s\\n' "$@" > "$STATE/ssh"
echo dump-bytes
exit "\${SSH_STATUS:-0}"`,
  );
  stub(
    join(home, "scripts", "restore_staging_data.sh"),
    `printf '%s' "$1" > "$STATE/restored"`,
  );
});

afterEach(() => {
  rmSync(home, { recursive: true });
});

const load = (sshStatus = 0) =>
  Bun.spawnSync(["bash", join(home, "scripts", "load_thursday_data.sh")], {
    stdin: "ignore",
    env: {
      PATH: `${join(home, "bin")}:${process.env.PATH}`,
      STATE: join(home, "state"),
      SSH_STATUS: String(sshStatus),
    },
  });
const read = (name: string) => readFileSync(join(home, "state", name), "utf8");

test("dumps thursday over SSH and restores the dump", () => {
  expect(load().exitCode).toBe(0);
  const [host, command] = read("ssh").split("\n");
  expect(host).toBe("thursday");
  expect(command).toContain("--path /alliance/thursday/server/ DB_PASSWORD");
  expect(command).toContain("pg_dump -h localhost -U alliance -d alliance");
  const [dump] = readdirSync(join(home, "db_dumps"));
  expect(dump).toMatch(/^thursday_dump_\d{8}_\d{6}\.pgcustom$/);
  expect(read("restored")).toEndWith(`db_dumps/${dump}`);
  expect(readFileSync(read("restored"), "utf8")).toBe("dump-bytes\n");
});

test("restores nothing when the dump fails", () => {
  expect(load(1).exitCode).toBe(1);
  expect(() => read("restored")).toThrow();
});

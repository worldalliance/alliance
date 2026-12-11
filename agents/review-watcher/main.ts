import { chmodSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { z } from "zod";
import { R, type Result } from "../../common/src/result";
import { createAgents } from "./agent";
import { exec } from "./exec";
import { createGitHub } from "./github";
import { createRunStore } from "./run";
import { createSlack } from "./slack";
import { Watcher } from "./watcher";

enum Command {
  Run = "run",
  Check = "check",
  Install = "install",
}

const LAUNCHD_LABEL = "com.alliance.review-watcher";
const POLL_MS = 60_000;
/** About ten minutes of failed passes, longer than a brief GitHub or network outage. */
const FAILED_TICKS_BEFORE_ALERT = 10;

const repoRoot = path.resolve(import.meta.dir, "../..");
const home = path.join(homedir(), ".alliance-review-watcher");
const configFile = path.join(home, "config.json");

const configSchema = z.object({
  githubToken: z.string().min(1),
  slackWebhook: z.url(),
});

type Config = z.infer<typeof configSchema>;

async function readConfig(): Promise<Result<Config, string>> {
  const file = Bun.file(configFile);
  if (!(await file.exists())) return R.failure(`${configFile} is missing`);
  if ((statSync(configFile).mode & 0o077) !== 0) {
    return R.failure(`${configFile} is readable by others: chmod 600 it`);
  }
  const json = await R.fromPromise(file.json());
  if (!json.ok) return R.failure(`${configFile} is not JSON`);
  const parsed = configSchema.safeParse(json.value);
  return parsed.success
    ? R.success(parsed.data)
    : R.failure(`${configFile}: ${z.prettifyError(parsed.error)}`);
}

function log(message: string): void {
  console.log(`${new Date().toISOString()} ${message}`);
}

async function run(config: Config): Promise<void> {
  const slack = createSlack({ webhook: config.slackWebhook, repoRoot });
  const watcher = new Watcher({
    github: createGitHub({
      token: config.githubToken,
      cwd: repoRoot,
      secrets: [config.githubToken, config.slackWebhook],
    }),
    agents: createAgents({ repoRoot, logDir: path.join(home, "agents") }),
    slack,
    store: createRunStore(path.join(home, "runs")),
    log,
    now: Date.now,
  });

  for (const name of ["SIGTERM", "SIGINT"] as const) {
    process.on(name, () => {
      void watcher.stop().finally(() => process.exit(0));
    });
  }

  // Holds the machine awake for as long as this process lives.
  Bun.spawn(["/usr/bin/caffeinate", "-is", "-w", String(process.pid)]);

  await watcher.recover();
  log("watching");
  let failedTicks = 0;
  while (true) {
    const tick = await R.fromPromiseFn(() => watcher.tick());
    if (tick.ok) {
      failedTicks = 0;
    } else {
      failedTicks += 1;
      log(`pass failed: ${tick.error.message}`);
      if (failedTicks === FAILED_TICKS_BEFORE_ALERT) {
        const sent = await slack.notify(
          null,
          "The review watcher can't reach GitHub, so labeled PRs aren't being reviewed. Its log is on the Mac mini.",
        );
        if (!sent.ok) log(sent.error.message);
      }
    }
    await Bun.sleep(POLL_MS);
  }
}

/** Reports every setup problem at once. */
async function check(): Promise<boolean> {
  const config = await readConfig();
  const tokenEnv = config.ok
    ? { ...process.env, GH_TOKEN: config.value.githubToken }
    : null;
  const { GH_TOKEN: _, GITHUB_TOKEN: __, ...plainEnv } = process.env;
  const passes = async (
    command: string[],
    env: Record<string, string | undefined> = plainEnv,
  ) => (await exec(command, { cwd: repoRoot, env })).ok;

  const problems = [
    config.ok ? null : config.error,
    tokenEnv &&
    !(await passes(["gh", "api", "repos/worldalliance/alliance"], tokenEnv))
      ? "the GitHub token can't read the repository"
      : null,
    (await passes(["claude", "auth", "status"]))
      ? null
      : "claude isn't signed in",
    (await passes(["codex", "login", "status"]))
      ? null
      : "codex isn't signed in, so levels 2 and 3 get one reviewer",
    (await passes(["gh", "auth", "status"]))
      ? "gh is signed in for this macOS user, so review agents could use that login: run gh auth logout"
      : null,
  ].filter((problem) => problem !== null);
  for (const problem of problems) console.error(`- ${problem}`);
  if (problems.length === 0) console.log("ready");
  return problems.length === 0;
}

function xml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

/** A LaunchAgent, not a daemon: the CLIs keep their logins in the user's keychain. */
function install(): void {
  const logFile = path.join(home, "watcher.log");
  const args = [
    process.execPath,
    path.join(repoRoot, "agents/review-watcher/main.ts"),
    Command.Run,
  ];
  const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>${LAUNCHD_LABEL}</string>
  <key>ProgramArguments</key>
  <array>${args.map((arg) => `<string>${xml(arg)}</string>`).join("")}</array>
  <key>WorkingDirectory</key><string>${xml(repoRoot)}</string>
  <key>EnvironmentVariables</key>
  <dict><key>PATH</key><string>${xml(process.env.PATH ?? "")}</string></dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>60</integer>
  <key>ExitTimeOut</key><integer>180</integer>
  <key>StandardOutPath</key><string>${xml(logFile)}</string>
  <key>StandardErrorPath</key><string>${xml(logFile)}</string>
</dict>
</plist>
`;
  const file = path.join(
    homedir(),
    "Library/LaunchAgents",
    `${LAUNCHD_LABEL}.plist`,
  );
  mkdirSync(path.dirname(file), { recursive: true });
  mkdirSync(home, { recursive: true });
  chmodSync(home, 0o700);
  writeFileSync(file, plist);
  console.log(`wrote ${file}\nstart it with:
launchctl bootstrap gui/$(id -u) ${file}`);
}

const command = z.enum(Command).safeParse(process.argv[2]);
if (!command.success) {
  console.error("usage: bun agents/review-watcher/main.ts run|check|install");
  process.exit(2);
}
const action = command.data;
switch (action) {
  case Command.Run: {
    const config = await readConfig();
    if (!config.ok) {
      log(config.error);
      process.exit(1);
    }
    await run(config.value);
    break;
  }
  case Command.Check:
    process.exit((await check()) ? 0 : 1);
    break;
  case Command.Install:
    install();
    break;
  default:
    action satisfies never;
}

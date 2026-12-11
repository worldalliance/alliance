import { R, type Result } from "../../common/src/result";
import { exec } from "./exec";

export interface Slack {
  /** Posts `text`, mentioning the Slack user of a GitHub login where one is mapped. */
  notify(login: string | null, text: string): Promise<Result<void, Error>>;
}

export function createSlack(options: {
  webhook: string;
  repoRoot: string;
}): Slack {
  async function mention(login: string): Promise<string> {
    const output = await exec([".github/actions/slack-mention/lookup.sh"], {
      cwd: options.repoRoot,
      env: {
        ...process.env,
        GITHUB_USERNAME: login,
        GITHUB_OUTPUT: "/dev/stdout",
      },
    });
    const found = R.unwrapOr(output, "")
      .trim()
      .replace(/^mention=/, "");
    return found || login;
  }

  return {
    async notify(login, text) {
      const prefix = login === null ? "" : `${await mention(login)} `;
      return R.fromPromiseFn(async () => {
        const response = await fetch(options.webhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: `${prefix}${text}` }),
          signal: AbortSignal.timeout(30_000),
        });
        if (!response.ok) {
          throw new Error(
            `Slack answered ${response.status}: ${await response.text()}`,
          );
        }
      });
    },
  };
}

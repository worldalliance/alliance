import { R, type Result } from "../../common/src/result";

export type ExecOptions = {
  cwd: string;
  env?: Record<string, string | undefined>;
  stdin?: string;
  timeoutMs?: number;
};

const DEFAULT_TIMEOUT_MS = 120_000;

/** Runs a command to its end and returns its stdout, or its stderr as the error. */
export async function exec(
  command: string[],
  options: ExecOptions,
): Promise<Result<string, Error>> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  return R.flatMap(
    await R.fromPromiseFn(async () => {
      const child = Bun.spawn(command, {
        cwd: options.cwd,
        env: options.env ?? process.env,
        stdin: new Blob([options.stdin ?? ""]),
        stdout: "pipe",
        stderr: "pipe",
        timeout: timeoutMs,
      });
      const [stdout, stderr, exitCode] = await Promise.all([
        new Response(child.stdout).text(),
        new Response(child.stderr).text(),
        child.exited,
      ]);
      return { stdout, stderr, exitCode };
    }),
    ({ stdout, stderr, exitCode }) =>
      exitCode === 0
        ? R.success(stdout)
        : R.failure(
            new Error(
              `${command.slice(0, 3).join(" ")} exited ${exitCode}: ${(stderr || stdout).trim().slice(-2000)}`,
            ),
          ),
  );
}

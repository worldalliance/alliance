export enum Level {
  Light = 1,
  Standard = 2,
  Full = 3,
}

/** Lets the watcher choose the level; the numbered labels force one. */
export const AUTO_LABEL = "review";

const LEVEL_LABELS: Record<Level, string> = {
  [Level.Light]: "review-1",
  [Level.Standard]: "review-2",
  [Level.Full]: "review-3",
};

const LEVELS_HIGHEST_FIRST = [Level.Full, Level.Standard, Level.Light];

const REVIEW_LABELS = new Set([AUTO_LABEL, ...Object.values(LEVEL_LABELS)]);

export function levelLabel(level: Level): string {
  return LEVEL_LABELS[level];
}

export function reviewLabels(labels: string[]): string[] {
  return labels.filter((label) => REVIEW_LABELS.has(label));
}

export type ChangedFile = { path: string; lines: number };

export type LevelChoice = { level: Level; reason: string };

const RISKY_PATHS: { pattern: RegExp; name: string }[] = [
  {
    pattern: /^server\/migrations\/|\.entity\.ts$/,
    name: "the database schema",
  },
  { pattern: /^server\/src\/auth\//, name: "authentication" },
  {
    pattern: /^\.github\/(workflows|actions)\/|^deploy\/|^terraform\//,
    name: "CI or deployment",
  },
];

const UNCOUNTED_PATHS =
  /^docs\/provenance\/|^server\/migrations\/|(^|\/)bun\.lock$|\.gen\.ts$|(^|\/)__snapshots__\/|\.(png|jpe?g|gif|webp)$/;

const FULL_REVIEW_OVER_LINES = 1000;
const LIGHT_REVIEW_UP_TO_LINES = 100;

export function chooseLevel(
  labels: string[],
  files: ChangedFile[],
): LevelChoice {
  const forced = LEVELS_HIGHEST_FIRST.find((level) =>
    labels.includes(LEVEL_LABELS[level]),
  );
  if (forced !== undefined) {
    return {
      level: forced,
      reason: `the \`${LEVEL_LABELS[forced]}\` label asks for it`,
    };
  }

  const risky = RISKY_PATHS.find(({ pattern }) =>
    files.some((file) => pattern.test(file.path)),
  );
  if (risky) {
    return { level: Level.Full, reason: `it changes ${risky.name}` };
  }

  const counted = files.filter((file) => !UNCOUNTED_PATHS.test(file.path));
  const lines = counted.reduce((sum, file) => sum + file.lines, 0);
  if (lines > FULL_REVIEW_OVER_LINES) {
    return { level: Level.Full, reason: `it changes ${lines} lines` };
  }
  if (counted.every((file) => /\.mdx?$/.test(file.path))) {
    return { level: Level.Light, reason: "it changes only documents" };
  }
  return {
    level: lines <= LIGHT_REVIEW_UP_TO_LINES ? Level.Light : Level.Standard,
    reason: `it changes ${lines} lines`,
  };
}

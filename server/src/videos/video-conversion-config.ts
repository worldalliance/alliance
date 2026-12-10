import { env, withoutTeamSecrets } from "src/config/env";

export type VideoConversionConfig = {
  sourceBucket: string;
  queueArn: string;
  roleArn: string;
};

/** Null where this server doesn't convert videos, such as on thursday. */
export function videoConversionConfig(): VideoConversionConfig | null {
  const sourceBucket = env("VIDEO_SOURCES_BUCKET");
  const queueArn = env("MEDIACONVERT_QUEUE_ARN");
  const roleArn = env("MEDIACONVERT_ROLE_ARN");
  if (!sourceBucket || !queueArn || !roleArn) return null;
  const offline = withoutTeamSecrets({
    NODE_ENV: env("NODE_ENV"),
    ALLIANCE_WITHOUT_TEAM_SECRETS: env("ALLIANCE_WITHOUT_TEAM_SECRETS"),
  });
  return offline ? null : { sourceBucket, queueArn, roleArn };
}

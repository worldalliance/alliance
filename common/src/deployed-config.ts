import { NodeEnv } from "./node-env";
import { ALLIANCE_LEGACY_DOMAIN, isLegacyAllianceHost } from "./url";

type DeployedNodeEnv = NodeEnv.Staging | NodeEnv.Production;

// The repo is public: only values that grant no access on their own belong
// here. The backends read their secrets from AWS SSM Parameter Store.
export type DeployedConfig = {
  DOMAIN_NAME: string;
  ALT_DOMAIN_NAME: string;
  DB_NAME: string;
  DB_PORT: number;
  APPLE_TEAM_ID: string;
  APPLE_KEY_ID: string;
  APPLE_SERVICES_ID: string;
  APPLE_BUNDLE_ID: string[];
  GOOGLE_CLIENT_ID: string;
  MAIL_FROM: string;
  SEND_DEV_NOTIFS: boolean;
  WAITLIST_PUBLIC_MAIL_DAILY_CAP: number | undefined;
  USE_CLOUDFRONT: boolean;
  CLOUDFRONT_DOMAIN: string | undefined;
  VIDEO_SOURCES_BUCKET: string | undefined;
  MEDIACONVERT_QUEUE_ARN: string | undefined;
  MEDIACONVERT_ROLE_ARN: string | undefined;
  POSTHOG_KEY: string;
  POSTHOG_PROJECT_ID: string;
};

const AWS_ACCOUNT_ID = "751910243706";

/** The names `terraform/video-conversion.tf` gives an environment's resources. */
const videoConversion = (environment: "dev" | "staging" | "prod") => ({
  VIDEO_SOURCES_BUCKET: `alliance-video-sources-${environment}-${AWS_ACCOUNT_ID}`,
  MEDIACONVERT_QUEUE_ARN: `arn:aws:mediaconvert:us-west-2:${AWS_ACCOUNT_ID}:queues/alliance-video-${environment}`,
  MEDIACONVERT_ROLE_ARN: `arn:aws:iam::${AWS_ACCOUNT_ID}:role/alliance-video-conversion-${environment}`,
});

const shared = {
  DB_NAME: "alliance",
  DB_PORT: 5432,
  APPLE_TEAM_ID: "629G87T7R5",
  APPLE_KEY_ID: "T32B4D3S84",
  APPLE_SERVICES_ID: "org.thealliance.signin",
  GOOGLE_CLIENT_ID:
    "498109422267-jla0nu3g91hpj838dj54di7hd09dmjgv.apps.googleusercontent.com",
  MAIL_FROM: "Alliance <alliance@thealliance.org>",
  USE_CLOUDFRONT: true,
} satisfies Partial<DeployedConfig>;

/** A deployed server: staging and production, plus thursday, a pre-release
 * environment that runs as staging on its own host with fixture data. */
export enum Deployment {
  Staging = "staging",
  Production = "production",
  Thursday = "thursday",
}

export type DeploymentSpec = {
  nodeEnv: DeployedNodeEnv;
  config: DeployedConfig;
  /** Its database is on RDS, reached over TLS verified with RDS's CA. */
  rds: boolean;
  /** It holds the team's third-party secrets: mail, SMS, push, sign-in, AI
   * detection, PostHog queries and Slack. */
  teamSecrets: boolean;
  /** Its login pages let anyone in as any member without a password. Only for a
   * deployment that lets nobody but the team reach it and holds no real data. */
  passwordlessLogin: boolean;
};

const staging: DeployedConfig = {
  ...shared,
  ...videoConversion("staging"),
  DOMAIN_NAME: "staging.thealliance.org",
  ALT_DOMAIN_NAME: "staging.worldalliance.org",
  APPLE_BUNDLE_ID: [
    "com.alliancefoundation.alliancemobile",
    "com.alliancefoundation.alliancemobile.dev",
    "com.alliancefoundation.alliancemobile.staging",
  ],
  SEND_DEV_NOTIFS: true,
  WAITLIST_PUBLIC_MAIL_DAILY_CAP: undefined,
  CLOUDFRONT_DOMAIN: "d1dzp7yye3nwsb.cloudfront.net",
  POSTHOG_KEY: "phc_Af7iQMRPzZS1T0MkYp20WgXyThUnWkNChHuYhuxomPS",
  POSTHOG_PROJECT_ID: "232423",
};

const deployments: Record<Deployment, DeploymentSpec> = {
  [Deployment.Staging]: {
    nodeEnv: NodeEnv.Staging,
    config: staging,
    rds: true,
    teamSecrets: true,
    passwordlessLogin: false,
  },
  [Deployment.Production]: {
    nodeEnv: NodeEnv.Production,
    config: {
      ...shared,
      ...videoConversion("prod"),
      DOMAIN_NAME: "thealliance.org",
      ALT_DOMAIN_NAME: "worldalliance.org",
      APPLE_BUNDLE_ID: [
        "com.alliancefoundation.alliancemobile",
        "com.alliancefoundation.alliancemobile.dev",
      ],
      SEND_DEV_NOTIFS: false,
      WAITLIST_PUBLIC_MAIL_DAILY_CAP: 500,
      CLOUDFRONT_DOMAIN: "dj92mxbdjuclo.cloudfront.net",
      POSTHOG_KEY: "phc_4Bkir1Px9qIRnMQfMWQPcGIq6wjodf9jtme8fty3ZLt",
      POSTHOG_PROJECT_ID: "188181",
    },
    rds: true,
    teamSecrets: true,
    passwordlessLogin: false,
  },
  // Runs any branch, so it holds nothing that reaches staging's or
  // production's data, nor any secret that could send a message.
  [Deployment.Thursday]: {
    nodeEnv: NodeEnv.Staging,
    config: {
      ...staging,
      DOMAIN_NAME: "thurs.thealliance.org",
      ALT_DOMAIN_NAME: "thurs.worldalliance.org",
      SEND_DEV_NOTIFS: false,
      USE_CLOUDFRONT: false,
      CLOUDFRONT_DOMAIN: undefined,
      VIDEO_SOURCES_BUCKET: undefined,
      MEDIACONVERT_QUEUE_ARN: undefined,
      MEDIACONVERT_ROLE_ARN: undefined,
    },
    rds: false,
    teamSecrets: false,
    passwordlessLogin: true,
  },
};

export function deploymentSpec(deployment: Deployment): DeploymentSpec {
  return deployments[deployment];
}

/** The deployment a server is unless `DEPLOYMENT` names another. */
export const defaultDeployment: Record<NodeEnv, Deployment | undefined> = {
  [NodeEnv.Staging]: Deployment.Staging,
  [NodeEnv.Production]: Deployment.Production,
  [NodeEnv.Development]: undefined,
  [NodeEnv.Test]: undefined,
};

/** `DOMAIN_NAME` is the new domain, which names the TLS certificate lineages and the API host. */
export function domainMove(
  config: Pick<DeployedConfig, "DOMAIN_NAME" | "ALT_DOMAIN_NAME">,
): { legacyDomain: string; newDomain: string } {
  const { DOMAIN_NAME, ALT_DOMAIN_NAME } = config;
  if (
    isLegacyAllianceHost(DOMAIN_NAME) ||
    !isLegacyAllianceHost(ALT_DOMAIN_NAME)
  ) {
    throw new Error(
      `ALT_DOMAIN_NAME ${ALT_DOMAIN_NAME} must be on ${ALLIANCE_LEGACY_DOMAIN} and DOMAIN_NAME ${DOMAIN_NAME} must not`,
    );
  }
  return { legacyDomain: ALT_DOMAIN_NAME, newDomain: DOMAIN_NAME };
}

/** Non-secret development settings, which a non-blank environment variable overrides. */
export const developmentEnv = {
  APPLE_TEAM_ID: shared.APPLE_TEAM_ID,
  APPLE_KEY_ID: shared.APPLE_KEY_ID,
  APPLE_SERVICES_ID: shared.APPLE_SERVICES_ID,
  APPLE_BUNDLE_ID:
    deployments[Deployment.Production].config.APPLE_BUNDLE_ID.join(","),
  GOOGLE_CLIENT_ID: shared.GOOGLE_CLIENT_ID,
  MAIL_FROM: shared.MAIL_FROM,
  SMTP_HOST: "smtp.mailgun.org",
  POSTHOG_KEY: "phc_9SGaaNrCkymPO9uVEKnjgv6IAZkzg4Fhv4xC0CJACOR",
  POSTHOG_PROJECT_ID: "188181",
  ASSETS_BUCKET: "alliance-assets-dev-32a7c624",
  ...videoConversion("dev"),
};

export function deployedConfigFor<E extends NodeEnv>(
  nodeEnv: E,
): E extends DeployedNodeEnv ? DeployedConfig : undefined;
export function deployedConfigFor(
  nodeEnv: NodeEnv,
): DeployedConfig | undefined {
  const deployment = defaultDeployment[nodeEnv];
  return deployment && deployments[deployment].config;
}

/** DOMAIN_NAME and ALT_DOMAIN_NAME have no server env key of their own. */
export function deployedConfigEnv(
  config: DeployedConfig,
): Record<keyof DeployedConfig, string | undefined> {
  return {
    DOMAIN_NAME: config.DOMAIN_NAME,
    ALT_DOMAIN_NAME: config.ALT_DOMAIN_NAME,
    DB_NAME: config.DB_NAME,
    DB_PORT: String(config.DB_PORT),
    APPLE_TEAM_ID: config.APPLE_TEAM_ID,
    APPLE_KEY_ID: config.APPLE_KEY_ID,
    APPLE_SERVICES_ID: config.APPLE_SERVICES_ID,
    APPLE_BUNDLE_ID: config.APPLE_BUNDLE_ID.join(","),
    GOOGLE_CLIENT_ID: config.GOOGLE_CLIENT_ID,
    MAIL_FROM: config.MAIL_FROM,
    SEND_DEV_NOTIFS: String(config.SEND_DEV_NOTIFS),
    WAITLIST_PUBLIC_MAIL_DAILY_CAP:
      config.WAITLIST_PUBLIC_MAIL_DAILY_CAP?.toString(),
    USE_CLOUDFRONT: String(config.USE_CLOUDFRONT),
    CLOUDFRONT_DOMAIN: config.CLOUDFRONT_DOMAIN,
    VIDEO_SOURCES_BUCKET: config.VIDEO_SOURCES_BUCKET,
    MEDIACONVERT_QUEUE_ARN: config.MEDIACONVERT_QUEUE_ARN,
    MEDIACONVERT_ROLE_ARN: config.MEDIACONVERT_ROLE_ARN,
    POSTHOG_KEY: config.POSTHOG_KEY,
    POSTHOG_PROJECT_ID: config.POSTHOG_PROJECT_ID,
  };
}

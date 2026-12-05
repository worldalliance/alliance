import { Deployment } from "@alliance/common/deployed-config";
import { describe, expect, it } from "bun:test";
import { committedEnv, validateServerEnv } from "./env";

const hostKeys = {
  NODE_ENV: "staging",
  DB_HOST: "localhost",
  DB_USERNAME: "alliance",
  DB_PASSWORD: "postgres",
  JWT_SECRET: "jwt",
  JWT_REFRESH_SECRET: "refresh",
  ASSETS_BUCKET: "bucket",
};

const problems = (source: Record<string, string | undefined>) => {
  const result = validateServerEnv(source);
  return result.ok ? [] : result.error;
};

describe("DEPLOYMENT", () => {
  it("runs thursday without the team's secrets or RDS, on thursday's URLs", () => {
    const result = validateServerEnv({ ...hostKeys, DEPLOYMENT: "thursday" });
    if (!result.ok) throw new Error(result.error.join("\n"));
    expect(result.value).toMatchObject({
      APP_URL: "https://thurs.thealliance.org",
      ALT_ADMIN_URL: "https://admin.thurs.worldalliance.org",
      SEND_DEV_NOTIFS: false,
      USE_CLOUDFRONT: false,
      DB_CA_CERT: undefined,
    });
  });

  it("still requires the team's secrets on staging", () => {
    expect(problems(hostKeys)).toEqual(
      expect.arrayContaining([
        "EXPO_ACCESS_TOKEN: missing",
        "TWILIO_AUTH_TOKEN: missing",
      ]),
    );
  });

  it("commits RDS's CA only for deployments on RDS", () => {
    expect(committedEnv(Deployment.Staging).DB_CA_CERT).toContain(
      "BEGIN CERTIFICATE",
    );
    expect(committedEnv(Deployment.Thursday).DB_CA_CERT).toBeUndefined();
  });

  it("refuses a deployment that runs under another NODE_ENV", () => {
    expect(
      problems({
        ...hostKeys,
        NODE_ENV: "test",
        DEPLOYMENT: "thursday",
      }),
    ).toEqual(["DEPLOYMENT: thursday runs as NODE_ENV=staging, not test"]);
  });
});

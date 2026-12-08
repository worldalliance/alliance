import { deploymentSpec } from "@alliance/common/deployed-config";
import { deploymentOf, env, requireEnv } from "../config/env";

import {
  assertWorktreeDatabase,
  DevDatabase,
  devPorts,
  PortCaller,
} from "@alliance/common/dev-ports";
import { PostgresConnectionOptions } from "typeorm/driver/postgres/PostgresConnectionOptions";
import { AppTypeOrmLogger } from "../utils/typeorm-logger";
import { instrumentedPg } from "./pool-metrics";
import { poolOptions } from "./pool-options";
import { SlugSubscriber } from "./slug.subscriber";

export const connectionOptions = (): PostgresConnectionOptions => {
  // The TypeORM CLI bypasses main.ts, and dotenv preserves an exported DB_NAME.
  assertWorktreeDatabase({
    ports: devPorts(PortCaller.Server),
    which: DevDatabase.Dev,
    actual: env("DB_NAME"),
  });

  const shared: PostgresConnectionOptions = {
    type: "postgres",
    host: env("DB_HOST"),
    port: env("DB_PORT"),
    username: env("DB_USERNAME"),
    password: env("DB_PASSWORD"),
    database: env("DB_NAME"),
    useUTC: true,
    ...poolOptions,
    driver: instrumentedPg,
    maxQueryExecutionTime: 100,
    logging: ["error", "warn"],
    logger: new AppTypeOrmLogger(),
    subscribers: [SlugSubscriber],
  };

  const deployment = deploymentOf({
    NODE_ENV: env("NODE_ENV"),
    DEPLOYMENT: env("DEPLOYMENT"),
  });
  return deployment && deploymentSpec(deployment).rds
    ? {
        ...shared,
        ssl: {
          rejectUnauthorized: true,
          ca: requireEnv("DB_CA_CERT"),
        },
        extra: {
          ssl: { rejectUnauthorized: true, ca: requireEnv("DB_CA_CERT") },
        },
      }
    : {
        ...shared,
      };
};

import { FormSchema } from "@alliance/common/forms/form-schema";
import { MailerModule } from "@nestjs-modules/mailer";
import { DynamicModule, INestApplication, Type } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { EventEmitterModule } from "@nestjs/event-emitter";
import { JwtService } from "@nestjs/jwt";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test, TestingModule } from "@nestjs/testing";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { TypeOrmModule } from "@nestjs/typeorm";
import type { Expo } from "expo-server-sdk";
import { insertForm } from "src/actions/form-slug";
import { AuthService } from "src/auth/auth.service";
import {
  ACCESS_COOKIE,
  JWTTokenType,
  REFRESH_COOKIE,
  sessionTokenPayload,
} from "src/auth/tokens";
import { Contract } from "src/contract/entities/contract.entity";
import { testConnectionOptions } from "src/datasources/dataSourceTest";
import { ForumModule } from "src/forum/forum.module";
import { LeaseModule } from "src/leases/lease.module";
import { NotificationKind } from "src/notification-settings/notification-kind";
import {
  NotificationPreference,
  PreferenceSource,
} from "src/notification-settings/notification-preference.entity";
import { NotificationChannel } from "src/notifs/notif-utils";
import { NotifsModule } from "src/notifs/notifs.module";
import { PosthogModule } from "src/posthog/posthog.module";
import { EXPO_CLIENT } from "src/push/push.service";
import { Form } from "src/tasks/entities/form.entity";
import {
  FormSnapshot,
  SnapshotHistoryOwner,
} from "src/tasks/entities/formsnapshot.entity";
import { FormSnapshotService } from "src/tasks/formsnapshot.service";
import {
  ContractEvent,
  ContractEventType,
} from "src/user/entities/contract-event.entity";
import { Tag } from "src/user/entities/tag.entity";
import { configureApp } from "src/utils/configure-app";
import { ALL_THROTTLERS } from "src/utils/throttle";
import supertest from "supertest";
import TestAgent from "supertest/lib/agent";
import { DataSource, type EntityTarget, type ObjectLiteral } from "typeorm";
import { ActionsModule } from "../src/actions/actions.module";
import { AuthModule } from "../src/auth/auth.module";
import { ContractModule } from "../src/contract/contract.module";
import { ReferralSource, User } from "../src/user/entities/user.entity";
import { UserModule } from "../src/user/user.module";
import { UserService } from "../src/user/user.service";

export interface TestContext {
  app: INestApplication;
  dataSource: DataSource;
  accessToken: string;
  adminAccessToken: string;
  jwtService: JwtService;
  testUserId: number;
  adminUserId: number;
  agent: TestAgent;
  defaultTag: Tag;
  defaultContractId: number;
}

/**
 * Polls `get` until `ready` accepts its value, for work an async listener does
 * after the request returns. A fixed timer instead leaves the caller flaky on a
 * loaded machine.
 */
export async function eventually<T>(
  get: () => Promise<T>,
  ready: (value: T) => boolean,
  label = "the expected value",
): Promise<T> {
  for (let attempt = 0; attempt < 100; attempt++) {
    const value = await get();
    if (ready(value)) {
      return value;
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error(`timed out waiting for ${label}`);
}

/**
 * Awaits the promises the spied method has returned so far. Prefer it to
 * `eventually` when the method returns the background work's promise.
 */
export const awaitCalls = (spy: jest.SpyInstance) =>
  Promise.all(spy.mock.results.map((result) => result.value));

/** Accepts every push without calling Expo. */
export function stubExpoClient(ctx: TestContext): void {
  const expo = ctx.app.get<Expo>(EXPO_CLIENT);
  jest
    .spyOn(expo, "chunkPushNotifications")
    .mockImplementation((messages) => [messages]);
  jest
    .spyOn(expo, "sendPushNotificationsAsync")
    .mockImplementation(async (messages) =>
      messages.map(() => ({ status: "ok", id: "receipt" })),
    );
}

/** Resolves once `queries` queries in the test database wait on a row lock. */
export function waitForLockWait(
  dataSource: DataSource,
  queries = 1,
): Promise<unknown> {
  return eventually(
    (): Promise<{ waiting: number }[]> =>
      dataSource.query(
        `SELECT count(*)::int AS waiting FROM pg_stat_activity
         WHERE datname = current_database() AND wait_event_type = 'Lock'`,
      ),
    ([row]) => row.waiting >= queries,
    `${queries} queries to wait on a lock`,
  );
}

/** Soft-deletes `deleted` right after the next account load. */
export function deleteAfterUserLoad(params: {
  ctx: TestContext;
  deleted: User;
}): void {
  const { ctx, deleted } = params;
  const userService = ctx.app.get(UserService);
  const findOneOrFail = userService.findOneOrFail.bind(userService);
  jest
    .spyOn(userService, "findOneOrFail")
    .mockImplementationOnce(async (id, relations) => {
      const loaded = await findOneOrFail(id, relations);
      await ctx.dataSource.getRepository(User).softDelete(deleted.id);
      return loaded;
    });
}

/**
 * Starts `write` while another transaction holds the row `FOR UPDATE`, as a
 * deletion does, then soft-deletes the row and commits. Resolves to what
 * `write` resolved or rejected with.
 */
export async function writeDuringDeletion(params: {
  dataSource: DataSource;
  target: EntityTarget<ObjectLiteral>;
  id: number | string;
  write: () => Promise<unknown>;
}): Promise<unknown> {
  const { dataSource, target, id, write } = params;
  const runner = dataSource.createQueryRunner();
  await runner.startTransaction();
  try {
    await runner.manager
      .createQueryBuilder(target, "row")
      .where("row.id = :id", { id })
      .setLock("pessimistic_write")
      .getOne();
    const settled = write().then(
      (value) => value,
      (err: unknown) => err,
    );
    await waitForLockWait(dataSource);
    await runner.manager.softDelete(target, id);
    await runner.commitTransaction();
    return await settled;
  } finally {
    if (runner.isTransactionActive) await runner.rollbackTransaction();
    await runner.release();
  }
}

type TokenSubject = { id: number; email: string; sessionGeneration?: number };

const withDefaultGeneration = (user: TokenSubject) => ({
  ...user,
  sessionGeneration: user.sessionGeneration ?? 0,
});

export function signAccessToken(
  jwtService: JwtService,
  user: TokenSubject,
): string {
  return jwtService.sign(
    sessionTokenPayload({
      user: withDefaultGeneration(user),
      tokenType: JWTTokenType.access,
    }),
    {
      secret: process.env.JWT_SECRET,
    },
  );
}

export async function sessionCookies(
  app: INestApplication,
  userId: number,
): Promise<[access: string, refresh: string]> {
  const tokens = await app.get(AuthService).refreshTokens(userId);
  return [
    `${ACCESS_COOKIE}=${tokens.access_token}`,
    `${REFRESH_COOKIE}=${tokens.refresh_token}`,
  ];
}

export function signImpersonationToken(
  jwtService: JwtService,
  user: TokenSubject,
): string {
  return jwtService.sign(
    sessionTokenPayload({
      user: withDefaultGeneration(user),
      tokenType: JWTTokenType.access,
      impersonation: { impersonator: undefined },
    }),
    {
      secret: process.env.JWT_SECRET,
    },
  );
}

export async function createTestApp(
  modules: (Type<unknown> | DynamicModule)[],
  options: { enableThrottle?: boolean; poolSize?: number } = {},
): Promise<TestContext> {
  const builder = Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        isGlobal: true,
        envFilePath: ".env.test",
      }),
      MailerModule.forRoot({
        transport: {
          jsonTransport: true,
        },
        template: {},
      }),
      EventEmitterModule.forRoot(),
      ThrottlerModule.forRoot(ALL_THROTTLERS),
      TypeOrmModule.forRoot(
        testConnectionOptions({ poolSize: options.poolSize }),
      ),
      LeaseModule,
      PosthogModule,
      AuthModule,
      ForumModule,
      ActionsModule,
      ContractModule,
      NotifsModule,
      UserModule,
      ...modules,
    ],
  });

  // Disable signup rate limiting by default. The burst limit is 5/min per IP and
  // the in-memory counter is shared across a whole spec (and never reset between
  // tests), so any spec that issues several registrations would hit 429. Tests
  // that specifically exercise the limit opt in with { enableThrottle: true }.
  if (!options.enableThrottle) {
    builder.overrideGuard(ThrottlerGuard).useValue({ canActivate: () => true });
  }

  const moduleFixture: TestingModule = await builder.compile();

  const app = moduleFixture.createNestApplication<NestExpressApplication>({
    bodyParser: false,
  });
  configureApp(app);
  await app.listen(0, "127.0.0.1");

  const dataSource = moduleFixture.get(DataSource);

  const userRepo = dataSource.getRepository(User);
  const tagRepo = dataSource.getRepository(Tag);
  const jwtService = moduleFixture.get<JwtService>(JwtService);

  const defaultTag = await tagRepo.save(
    tagRepo.create({ name: "Default Tag", description: "Default Tag" }),
  );

  const contractRepo = dataSource.getRepository(Contract);
  const defaultContract = await contractRepo.save(
    contractRepo.create({
      markdown: "# Test Contract",
      startDate: new Date(0),
    }),
  );

  const user = await userRepo.save(
    userRepo.create({
      email: "user@example.com",
      password: "pass",
      name: "Test User",
      referralSource: ReferralSource.None,
      tags: [defaultTag],
    }),
  );

  const adminUser = await userRepo.save(
    userRepo.create({
      email: "admin@example.com",
      password: "pass",
      name: "Test Admin",
      admin: true,
      referralSource: ReferralSource.None,
      tags: [defaultTag],
    }),
  );

  const accessToken = signAccessToken(jwtService, user);

  const adminAccessToken = signAccessToken(jwtService, adminUser);

  const agent = supertest.agent(app.getHttpServer());

  // start agent as logged in user
  await agent.post("/auth/login").send({
    email: "user@example.com",
    password: "pass",
    mode: "cookie",
  });

  return {
    app,
    dataSource,
    accessToken,
    adminAccessToken,
    jwtService,
    testUserId: user.id,
    adminUserId: adminUser.id,
    agent,
    defaultTag,
    defaultContractId: defaultContract.id,
  };
}

export async function closeTestApp(app: INestApplication): Promise<void> {
  // Bun's server.close() doesn't call back while a request is in flight, so
  // app.close() alone can hang until the hook timeout.
  app.getHttpServer().closeAllConnections();
  // eslint-disable-next-line test-app/close -- the one place app.close() runs
  await app.close();
}

function snapshotService(dataSource: DataSource): FormSnapshotService {
  return new FormSnapshotService(dataSource.getRepository(FormSnapshot));
}

export async function createFormSnapshot(
  dataSource: DataSource,
  schema: Record<string, unknown> | FormSchema,
): Promise<FormSnapshot> {
  return snapshotService(dataSource).findOrCreate(
    schema as Record<string, unknown>,
  );
}

export async function attachFormSnapshot(
  dataSource: DataSource,
  formId: number,
  formSnapshotId: number,
): Promise<void> {
  await snapshotService(dataSource).recordHistorical({
    owner: SnapshotHistoryOwner.Form,
    ownerId: formId,
    snapshotId: formSnapshotId,
  });
}

export async function createFormWithSnapshot(
  dataSource: DataSource,
  data: {
    title: string;
    schema: Record<string, unknown> | FormSchema;
  },
): Promise<{ form: Form; snapshot: FormSnapshot }> {
  const snapshot = await createFormSnapshot(dataSource, data.schema);
  const form = await dataSource.transaction((em) =>
    insertForm(em, {
      form: { title: data.title, formSnapshotId: snapshot.id },
      placement: null,
    }),
  );
  return { form, snapshot };
}

export async function setPreference(
  ctx: Pick<TestContext, "dataSource">,
  params: {
    userId: number;
    kind: NotificationKind;
    channel: NotificationChannel;
    enabled: boolean;
  },
): Promise<void> {
  await ctx.dataSource
    .getRepository(NotificationPreference)
    .save({ ...params, source: PreferenceSource.Member });
}

/**
 * Give a fixture user an active contract. Anyone added to a group through
 * `addUsersToCommunityAndRefreshConversation` needs one — fixtures built by
 * saving a bare `User` have no contract events at all.
 */
export async function giveActiveContract(
  ctx: Pick<TestContext, "dataSource" | "defaultContractId">,
  userId: number,
): Promise<void> {
  await ctx.dataSource.getRepository(ContractEvent).save({
    user: { id: userId },
    type: ContractEventType.SIGNED,
    date: new Date(),
    contract: { id: ctx.defaultContractId },
  });
}

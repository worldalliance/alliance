import { NodeEnv } from "@alliance/common/node-env";
import { MailerModule } from "@nestjs-modules/mailer";
import { PugAdapter } from "@nestjs-modules/mailer/adapters/pug.adapter";
import { Module, OnModuleInit } from "@nestjs/common";
import { EventEmitterModule } from "@nestjs/event-emitter";
import { MulterModule } from "@nestjs/platform-express";
import { ScheduleModule } from "@nestjs/schedule";
import { ThrottlerModule } from "@nestjs/throttler";
import { TypeOrmModule } from "@nestjs/typeorm";
import multer from "multer";
import { ActionPartnershipsModule } from "./action-partnerships/action-partnerships.module";
import { ActionsModule } from "./actions/actions.module";
import { AnalyticsModule } from "./analytics/analytics.module";
import { AppController } from "./app.controller";
import { AuthModule } from "./auth/auth.module";
import { CampaignModule } from "./campaign/campaign.module";
import { ClusterModule } from "./cluster/cluster.module";
import { CommunityModule } from "./community/community.module";
import { env } from "./config/env";
import { ContractModule } from "./contract/contract.module";
import { CustomLinksModule } from "./custom-links/custom-links.module";
import { connectionOptions } from "./datasources/connection-options";
import { EventLogModule } from "./eventlog/eventlog.module";
import { FormulasModule } from "./formulas/formulas.module";
import { ForumModule } from "./forum/forum.module";
import { GeoModule } from "./geo/geo.module";
import { HealthModule } from "./health/health.module";
import { HostedDocsModule } from "./hosted-docs/hosted-docs.module";
import { ImagesModule } from "./images/images.module";
import { KoraModule } from "./kora/kora.module";
import { LeaseModule } from "./leases/lease.module";
import { LikesModule } from "./likes/likes.module";
import { LinkPreviewModule } from "./link-preview/link-preview.module";
import { LinkTrackingModule } from "./link-tracking/link-tracking.module";
import { MailModule } from "./mail/mail.module";
import { MemberListsModule } from "./member-lists/member-lists.module";
import { MessagingModule } from "./messaging/messaging.module";
import { MmsModule } from "./mms/mms.module";
import { NotifsModule } from "./notifs/notifs.module";
import { PosthogModule } from "./posthog/posthog.module";
import { PushModule } from "./push/push.module";
import { S3Module } from "./s3/s3.module";
import { SearchModule } from "./search/search.module";
import { ShareCardsModule } from "./share-cards/share-cards.module";
import { ShareUrlsModule } from "./share-urls/share-urls.module";
import { SuitePartitionsModule } from "./suite-partitions/suite-partitions.module";
import { TasksModule } from "./tasks/tasks.module";
import { ReferralSource } from "./user/entities/user.entity";
import { UserModule } from "./user/user.module";
import { UserService } from "./user/user.service";
import { ALL_THROTTLERS } from "./utils/throttle";
import { VideosModule } from "./videos/videos.module";
import { WaitlistModule } from "./waitlist/waitlist.module";

if (!("polyfilled" in Intl.DateTimeFormat)) {
  throw new Error(
    "FormatJS isn't loaded. Preload src/intl-timezone.ts, as server/bunfig.toml and the repl script do.",
  );
}

@Module({
  imports: [
    MailerModule.forRoot({
      transport: {
        host: env("SMTP_HOST"),
        port: 587,
        secure: false,
        auth: {
          user: env("SMTP_USER"),
          pass: env("SMTP_PASSWORD"),
        },
      },
      template: {
        dir: __dirname + "/templates",
        adapter: new PugAdapter(),
        options: {
          strict: true,
        },
      },
    }),
    S3Module,
    MulterModule.register({
      storage: multer.memoryStorage(),
    }),
    EventEmitterModule.forRoot(),
    ThrottlerModule.forRoot(ALL_THROTTLERS),
    PosthogModule,
    AuthModule,
    UserModule,
    CommunityModule,
    ContractModule,
    ClusterModule,
    TypeOrmModule.forRoot({ ...connectionOptions(), autoLoadEntities: true }),
    ScheduleModule.forRoot(),
    LeaseModule,
    HealthModule,
    ActionsModule,
    ActionPartnershipsModule,
    ImagesModule,
    VideosModule,
    ForumModule,
    LikesModule,
    LinkPreviewModule,
    NotifsModule,
    GeoModule,
    LinkTrackingModule,
    MailModule,
    SearchModule,
    ShareUrlsModule,
    CustomLinksModule,
    FormulasModule,
    MemberListsModule,
    SuitePartitionsModule,
    HostedDocsModule,
    CampaignModule,
    TasksModule,
    ShareCardsModule,
    MmsModule,
    AnalyticsModule,
    MessagingModule,
    PushModule,
    EventLogModule,
    WaitlistModule,
    KoraModule,
  ],
  controllers: [AppController],
})
export class AppModule implements OnModuleInit {
  constructor(private userService: UserService) {}

  async onModuleInit() {
    const adminUser = env("ADMIN_USER");
    if (adminUser && env("NODE_ENV") !== NodeEnv.Production) {
      const user = await this.userService.findOneByEmail(adminUser);
      if (user) {
        await this.userService.setAdmin(user.id, true);
      } else {
        await this.userService.create({
          email: adminUser,
          password: env("ADMIN_PASSWORD"),
          name: "Admin",
          admin: true,
          referralSource: ReferralSource.None,
        });
      }
    }
  }
}

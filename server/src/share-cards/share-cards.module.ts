import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ActionsModule } from "src/actions/actions.module";
import { Community } from "src/community/entities/community.entity";
import { ShareUrlsModule } from "src/share-urls/share-urls.module";
import { Form } from "src/tasks/entities/form.entity";
import { FormResponse } from "src/tasks/entities/formresponse.entity";
import { User } from "src/user/entities/user.entity";
import { ShareCard } from "./entities/share-card.entity";
import { ShareCardContentService } from "./share-card-content.service";
import { ShareCardPicturesService } from "./share-card-pictures.service";
import { ShareCardsController } from "./share-cards.controller";
import { ShareCardsService } from "./share-cards.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([ShareCard, Form, FormResponse, User, Community]),
    ActionsModule,
    ShareUrlsModule,
  ],
  controllers: [ShareCardsController],
  providers: [
    ShareCardsService,
    ShareCardContentService,
    ShareCardPicturesService,
  ],
})
export class ShareCardsModule {}

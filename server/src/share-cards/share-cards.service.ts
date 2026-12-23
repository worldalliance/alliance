import { earliestCreatedGroup } from "@alliance/common/community";
import { publicDisplayName } from "@alliance/common/displayName";
import type { ShareCard as ShareCardConfig } from "@alliance/common/forms/share-card";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { randomBytes } from "node:crypto";
import { Community } from "src/community/entities/community.entity";
import { StoredInviteAssignmentKind } from "src/share-urls/invite-assignment-kind";
import { shareUrlPublicUrl } from "src/share-urls/share-url-public-url";
import { ShareUrlsService } from "src/share-urls/share-urls.service";
import { User } from "src/user/entities/user.entity";
import { Repository } from "typeorm";
import {
  ShareCard,
  storedShareCardContentSchema,
} from "./entities/share-card.entity";
import { ShareCardContentService } from "./share-card-content.service";
import { renderShareCard, ShareCardImage } from "./share-card-render";

const PREVIEW_SIZE = 600;
const CACHED_IMAGES = 200;

const backgroundOf = (config: ShareCardConfig, backgroundId: string) => {
  const background = config.backgrounds.find(({ id }) => id === backgroundId);
  if (!background)
    throw new BadRequestException("That background isn't on this card");
  return background;
};

@Injectable()
export class ShareCardsService {
  /** Rendered images by token and the faces they show, oldest first. */
  private readonly images = new Map<string, Buffer>();

  constructor(
    @InjectRepository(ShareCard)
    private readonly shareCardRepository: Repository<ShareCard>,
    @InjectRepository(Community)
    private readonly communityRepository: Repository<Community>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly content: ShareCardContentService,
    private readonly shareUrls: ShareUrlsService,
  ) {}

  async preview(params: {
    formId: number;
    userId: number;
    backgroundId: string;
  }): Promise<Buffer> {
    const shared = await this.content.latestResponse(params);
    const background = backgroundOf(shared.card, params.backgroundId);
    return renderShareCard({
      content: await this.content.content({ shared, userId: params.userId }),
      background,
      size: PREVIEW_SIZE,
      format: ShareCardImage.Jpeg,
    });
  }

  /** The member's card for the form with `backgroundId`, made the first time they share it and unchanged after. */
  async share(params: {
    formId: number;
    userId: number;
    backgroundId: string;
  }): Promise<ShareCard> {
    const { formId, userId, backgroundId } = params;
    const mine = await this.shareCardRepository.findBy({ formId, userId });
    const existing = mine.find((card) => card.backgroundId === backgroundId);
    if (existing) return existing;
    const shared = await this.content.latestResponse({ formId, userId });
    backgroundOf(shared.card, backgroundId);
    await this.shareCardRepository
      .createQueryBuilder()
      .insert()
      .values({
        token: randomBytes(16).toString("base64url"),
        formId,
        userId,
        formResponseId: shared.response.id,
        backgroundId,
        content: await this.content.content({ shared, userId }),
        // Every background's link invites to the same place.
        inviteUrl: mine[0]?.inviteUrl ?? (await this.inviteUrl(userId)),
      })
      .orIgnore()
      .execute();
    return this.shareCardRepository.findOneByOrFail({
      formId,
      userId,
      backgroundId,
    });
  }

  async findByToken(
    token: string,
  ): Promise<{ card: ShareCard; memberName: string }> {
    const card = await this.shareCardRepository.findOneBy({ token });
    if (!card) throw new NotFoundException("This card isn't shared");
    const user = await this.userRepository.findOneByOrFail({ id: card.userId });
    return { card, memberName: publicDisplayName(user) };
  }

  async image(token: string): Promise<Buffer> {
    // Read before the cache, so a card whose member deleted their account stops showing.
    const card = await this.shareCardRepository.findOne({
      where: { token },
      select: {
        id: true,
        formResponseId: true,
        backgroundId: true,
        content: true,
      },
    });
    if (!card) throw new NotFoundException("This card isn't shared");
    const content = storedShareCardContentSchema.parse(card.content);
    const shown = await this.content.publicFaceIds(
      content.faces.map(({ userId }) => userId),
    );
    const faces = content.faces.filter(({ userId }) => shown.has(userId));
    // Keyed by the faces too, so a member who withdraws leaves the cached card.
    const key = `${token}:${faces.map(({ userId }) => userId).join(",")}`;
    const cached = this.images.get(key);
    if (cached) return cached;
    const { card: config } = await this.content.responseById(
      card.formResponseId,
    );
    const png = await renderShareCard({
      content: { ...content, faces },
      background: backgroundOf(config, card.backgroundId),
    });
    this.images.set(key, png);
    if (this.images.size > CACHED_IMAGES) {
      const [oldest] = this.images.keys();
      this.images.delete(oldest);
    }
    return png;
  }

  /**
   * The invites page's link for the member's earliest created group: a link
   * into that group when they lead it, else their open invite.
   */
  private async inviteUrl(userId: number): Promise<string> {
    const groups = await this.communityRepository.find({
      where: { users: { id: userId } },
      relations: { leaders: true },
      select: { id: true, createdAt: true, leaders: { id: true } },
    });
    const group = earliestCreatedGroup(groups);
    const owner = { type: "user" as const, userId };
    const link = group?.leaders?.some((leader) => leader.id === userId)
      ? await this.shareUrls.createDuplicateForInvite(owner, null, {
          kind: StoredInviteAssignmentKind.Community,
          communityId: group.id,
        })
      : await this.shareUrls.getOrCreateForInvite(owner);
    return shareUrlPublicUrl(link);
  }
}

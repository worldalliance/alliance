import { publicDisplayName } from "@alliance/common/displayName";
import type { FormSchema } from "@alliance/common/forms/form-schema";
import type { FormValue } from "@alliance/common/forms/form-value";
import { schemaWithResolvedOptions } from "@alliance/common/forms/formula-options";
import type { ShareCard } from "@alliance/common/forms/share-card";
import { resolveShareCardText } from "@alliance/common/forms/share-card-text";
import { isUploadKey } from "@alliance/common/image-src";
import { CoverKind, updateCovers } from "@alliance/common/update-covers";
import { videoPosterUrl } from "@alliance/common/video-src";
import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource, InjectRepository } from "@nestjs/typeorm";
import { sqlIsLatestCompletion } from "src/actions/action-activity-status";
import { ActionCardsService } from "src/actions/action-cards.service";
import type { ActionCardDto } from "src/actions/dto/action-card.dto";
import { MemberStatsService } from "src/actions/member-stats.service";
import { apiBaseUrl, getImageSource } from "src/images/images.service";
import {
  FormResponse,
  loadedFormResponseSnapshot,
  parseFormResponse,
  type ParsedFormResponse,
} from "src/tasks/entities/formresponse.entity";
import { formSchemaOf } from "src/tasks/form-snapshot-schema";
import { User } from "src/user/entities/user.entity";
import { sqlUserHasProfilePicture } from "src/user/profile-picture";
import { DataSource, Repository } from "typeorm";
import { embeddableImage, type ShareCardContent } from "./share-card-render";

const FACES = 3;
/** Pictures tried in turn for the project, so one that fails to load doesn't leave the slot empty. */
const PROJECT_PICTURE_TRIES = 3;
const IMAGE_TIMEOUT_MS = 3000;

export type SharedResponse = {
  response: ParsedFormResponse;
  schema: FormSchema;
  card: ShareCard;
};

@Injectable()
export class ShareCardContentService {
  private readonly logger = new Logger(ShareCardContentService.name);

  constructor(
    @InjectRepository(FormResponse)
    private readonly responseRepository: Repository<FormResponse>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly memberStats: MemberStatsService,
    private readonly actionCards: ActionCardsService,
  ) {}

  async latestResponse(params: {
    formId: number;
    userId: number;
  }): Promise<SharedResponse> {
    const stored = await this.responseRepository.findOne({
      where: { formId: params.formId, user: { id: params.userId } },
      order: { id: "DESC" },
      relations: { formSnapshot: true },
    });
    if (!stored) throw new NotFoundException("You haven't submitted this form");
    return this.sharedResponse(stored);
  }

  async responseById(id: number): Promise<SharedResponse> {
    const stored = await this.responseRepository.findOneOrFail({
      where: { id },
      relations: { formSnapshot: true },
    });
    return this.sharedResponse(stored);
  }

  private sharedResponse(stored: FormResponse): SharedResponse {
    const response = parseFormResponse(stored);
    const schema = schemaWithResolvedOptions(
      formSchemaOf(loadedFormResponseSnapshot(stored)),
      new Map(Object.entries(response.formulaChoices)),
    );
    if (!schema.shareCard) {
      throw new NotFoundException("This form has no share card");
    }
    return { response, schema, card: schema.shareCard };
  }

  async content(params: {
    shared: SharedResponse;
    userId: number;
  }): Promise<ShareCardContent> {
    const { shared, userId } = params;
    const { response, schema, card } = shared;
    const answers: Record<string, FormValue> = response.answers;
    const projectAnswer =
      card.projectFieldId !== undefined
        ? answers[card.projectFieldId]
        : undefined;
    const projectId =
      typeof projectAnswer === "string" && /^[1-9][0-9]*$/.test(projectAnswer)
        ? Number(projectAnswer)
        : undefined;

    const [user, stats, faces, projects] = await Promise.all([
      this.userRepository.findOneByOrFail({ id: userId }),
      this.memberStats.computeForUser(userId),
      card.caption ? this.facePictures(userId) : Promise.resolve([]),
      projectId === undefined
        ? Promise.resolve([])
        : this.actionCards.cardsForUser({ userId, actionIds: [projectId] }),
    ]);
    const text = resolveShareCardText({
      schema,
      card,
      answers,
      memberStats: stats,
    });
    if (!text.ok) {
      throw new InternalServerErrorException(
        `Form ${response.formId}'s share card can't be filled in: ${text.error}`,
      );
    }
    const [project] = projects;
    const [memberPhoto, projectImage, ...faceImages] = await Promise.all([
      user.anonymous
        ? Promise.resolve(null)
        : this.fetchImage({ src: user.profilePicture, size: 192 }),
      project ? this.projectPicture(project) : Promise.resolve(null),
      ...faces.map((face) =>
        this.fetchImage({ src: face.profilePicture, size: 128 }),
      ),
    ]);
    return {
      memberName: publicDisplayName(user),
      memberPhoto,
      text: text.value,
      faces: faces.map((face, index) => ({
        photo: faceImages[index] ?? null,
        name: face.name,
      })),
      project: project
        ? {
            name: project.name,
            image: projectImage,
            updateTitle: project.latestUpdate?.title ?? null,
          }
        : null,
    };
  }

  /**
   * Profile pictures of members who completed an action the member completed
   * and share their profile publicly, those in one of the member's groups
   * first.
   */
  private async facePictures(
    userId: number,
  ): Promise<{ profilePicture: string; name: string }[]> {
    return await this.dataSource.query<
      { profilePicture: string; name: string }[]
    >(
      `SELECT u."profilePicture", u.name
       FROM "user" u
       WHERE u.id <> $1
         AND u."deletedAt" IS NULL
         AND NOT u.anonymous
         AND u."shareInfoPublicly"
         AND ${sqlUserHasProfilePicture('u."profilePicture"')}
         AND EXISTS (
           SELECT 1 FROM action_activity mine
           JOIN action_activity other
             ON other."actionId" = mine."actionId" AND other."userId" = u.id
           WHERE mine."userId" = $1
             AND ${sqlIsLatestCompletion("mine")}
             AND ${sqlIsLatestCompletion("other")}
         )
       ORDER BY EXISTS (
           SELECT 1 FROM community_users_user a
           JOIN community_users_user b ON b."communityId" = a."communityId"
           WHERE a."userId" = $1 AND b."userId" = u.id
         ) DESC, u.id
       LIMIT $2`,
      [userId, FACES],
    );
  }

  /** The picture the project's update card leads with, as the app picks it. */
  private async projectPicture(project: ActionCardDto): Promise<string | null> {
    const covers = updateCovers({
      cardImage: project.latestUpdate?.cardImage ?? null,
      schema: project.latestUpdate?.schema ?? null,
      actionImage: project.image,
    });
    for (const cover of covers.slice(0, PROJECT_PICTURE_TRIES)) {
      const picture =
        cover.kind === CoverKind.Image
          ? await this.fetchImage({ src: cover.src, size: 360, staffUrl: true })
          : cover.videoId === undefined
            ? null
            : await this.fetchUrl({
                url: videoPosterUrl({
                  videoId: cover.videoId,
                  apiUrl: apiBaseUrl(),
                }),
                size: 360,
              });
      if (picture) return picture;
    }
    return null;
  }

  /**
   * Uploads, and with `staffUrl` the https urls staff set on actions. A
   * member's picture is fetched only as an upload, so a url a member set
   * can't make the server request an arbitrary address.
   */
  private async fetchImage(params: {
    src: string | null;
    size: number;
    staffUrl?: boolean;
  }): Promise<string | null> {
    const { src, size, staffUrl = false } = params;
    if (!src) return null;
    const url = isUploadKey(src)
      ? getImageSource(src)
      : staffUrl && /^https:\/\//.test(src)
        ? src
        : null;
    return url ? await this.fetchUrl({ url, size }) : null;
  }

  private async fetchUrl(params: {
    url: string;
    size: number;
  }): Promise<string | null> {
    const { url, size } = params;
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`status ${response.status}`);
      return await embeddableImage({
        bytes: Buffer.from(await response.arrayBuffer()),
        size,
      });
    } catch (error) {
      this.logger.warn(
        `Couldn't load ${url} for a share card: ${String(error)}`,
      );
      return null;
    }
  }
}

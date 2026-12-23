import { publicDisplayName } from "@alliance/common/displayName";
import { actionCardIds } from "@alliance/common/forms/action-cards";
import type { FormSchema } from "@alliance/common/forms/form-schema";
import type { FormValue } from "@alliance/common/forms/form-value";
import { schemaWithResolvedOptions } from "@alliance/common/forms/formula-options";
import type { MemberStats } from "@alliance/common/forms/member-stats";
import type { ShareCard } from "@alliance/common/forms/share-card";
import { resolveShareCardText } from "@alliance/common/forms/share-card-text";
import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource, InjectRepository } from "@nestjs/typeorm";
import { ActionCardsService } from "src/actions/action-cards.service";
import { ActionFormLinksService } from "src/actions/action-form-links.service";
import { sqlCoCompletions } from "src/actions/co-participants";
import { MemberStatsService } from "src/actions/member-stats.service";
import { Form, loadedFormSnapshot } from "src/tasks/entities/form.entity";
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
import type { StoredShareCardContent } from "./entities/share-card.entity";
import { ShareCardPicturesService } from "./share-card-pictures.service";

const FACES = 3;
/** How long a preview's content is kept for the copy that usually follows it. */
const CONTENT_REUSE_MS = 10 * 60 * 1000;
/** How long what's prepared when a member opens the form is kept for when they submit it. */
const PREPARED_REUSE_MS = 60 * 60 * 1000;

/** Members whose face a public card may show. */
const sqlPublicFace = (alias: string) =>
  `${alias}."deletedAt" IS NULL
   AND NOT ${alias}.anonymous
   AND ${alias}."shareInfoPublicly"
   AND ${sqlUserHasProfilePicture(`${alias}."profilePicture"`)}`;

export type SharedResponse = {
  response: ParsedFormResponse;
  schema: FormSchema;
  card: ShareCard;
};

type Face = { id: number; photo: string | null; name: string };
/** The slow parts of a card that don't depend on the member's answers. */
type MemberParts = { stats: MemberStats; faces: Face[] };
type Kept<T> = Map<string, { at: number; value: Promise<T> }>;

/** The value kept under `key`, or `make`'s, kept unless it fails. */
function reuse<T>(params: {
  kept: Kept<T>;
  key: string;
  forMs: number;
  make: () => Promise<T>;
}): Promise<T> {
  const { kept, key, forMs, make } = params;
  const now = Date.now();
  for (const [k, entry] of kept) {
    if (now - entry.at > forMs) kept.delete(k);
  }
  const existing = kept.get(key);
  if (existing) return existing.value;
  const value = make();
  kept.set(key, { at: now, value });
  value.catch(() => {
    if (kept.get(key)?.value === value) kept.delete(key);
  });
  return value;
}

@Injectable()
export class ShareCardContentService {
  /** By response id, so copying the link reuses what its preview resolved. */
  private readonly contents: Kept<StoredShareCardContent> = new Map();
  /** By member and form. */
  private readonly prepared: Kept<MemberParts> = new Map();

  constructor(
    @InjectRepository(FormResponse)
    private readonly responseRepository: Repository<FormResponse>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Form)
    private readonly formRepository: Repository<Form>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly memberStats: MemberStatsService,
    private readonly actionCards: ActionCardsService,
    private readonly formLinks: ActionFormLinksService,
    private readonly pictures: ShareCardPicturesService,
  ) {}

  /**
   * Resolves what it can of a member's card before they submit the form, so
   * the card is quick to draw once they do.
   */
  async prepare(params: { formId: number; userId: number }): Promise<void> {
    const { formId, userId } = params;
    const form = await this.formRepository.findOne({
      where: { id: formId },
      relations: { formSnapshot: true },
    });
    if (!form) throw new NotFoundException("Form not found");
    const schema = formSchemaOf(loadedFormSnapshot(form));
    const card = schema.shareCard;
    if (!card) throw new NotFoundException("This form has no share card");
    const projectField = schema.pages
      .flatMap((page) => page.fields)
      .find((field) => field.id === card.projectFieldId);
    // Reopening the form counts the tasks finished since.
    this.prepared.delete(`${userId}:${formId}`);
    await Promise.all([
      this.memberParts({ userId, formId, card }),
      this.userRepository
        .findOneByOrFail({ id: userId })
        .then((user) => this.memberPhoto(user)),
      projectField?.type === "input" && projectField.kind === "radio"
        ? this.actionCards
            .cardsForUser({ userId, actionIds: actionCardIds(projectField) })
            .then((projects) =>
              Promise.all(
                projects.map((project) => this.pictures.project(project)),
              ),
            )
        : null,
    ]);
  }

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

  /** The card's content, reusing one resolved for the same response in the last few minutes. */
  content(params: {
    shared: SharedResponse;
    userId: number;
  }): Promise<StoredShareCardContent> {
    return reuse({
      kept: this.contents,
      key: String(params.shared.response.id),
      forMs: CONTENT_REUSE_MS,
      make: () => this.resolveContent(params),
    });
  }

  private memberParts(params: {
    userId: number;
    formId: number;
    card: ShareCard;
  }): Promise<MemberParts> {
    const { userId, formId, card } = params;
    return reuse({
      kept: this.prepared,
      key: `${userId}:${formId}`,
      forMs: PREPARED_REUSE_MS,
      make: async () => {
        const [stats, faces] = await Promise.all([
          this.memberStats.computeForUser({ userId, formId }),
          card.caption ? this.faces({ userId, formId }) : [],
        ]);
        return { stats, faces };
      },
    });
  }

  private async memberPhoto(user: User): Promise<string | null> {
    return user.anonymous
      ? null
      : this.pictures.load({ src: user.profilePicture, size: 192 });
  }

  /** Of these members, the ids whose faces a public card may still show. */
  async publicFaceIds(userIds: number[]): Promise<Set<number>> {
    if (userIds.length === 0) return new Set();
    const rows = await this.dataSource.query<{ id: number }[]>(
      `SELECT u.id FROM "user" u WHERE u.id = ANY($1) AND ${sqlPublicFace("u")}`,
      [userIds],
    );
    return new Set(rows.map(({ id }) => id));
  }

  private async resolveContent(params: {
    shared: SharedResponse;
    userId: number;
  }): Promise<StoredShareCardContent> {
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

    const [user, { stats, faces }, project] = await Promise.all([
      this.userRepository.findOneByOrFail({ id: userId }).then(async (row) => ({
        name: publicDisplayName(row),
        photo: await this.memberPhoto(row),
      })),
      this.memberParts({ userId, formId: response.formId, card }),
      projectId === undefined ? null : this.project({ userId, projectId }),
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
    return {
      memberName: user.name,
      memberPhoto: user.photo,
      text: text.value,
      faces: faces.map(({ id, photo, name }) => ({ userId: id, photo, name })),
      project,
    };
  }

  private async project(params: {
    userId: number;
    projectId: number;
  }): Promise<StoredShareCardContent["project"]> {
    const [project] = await this.actionCards.cardsForUser({
      userId: params.userId,
      actionIds: [params.projectId],
    });
    return project
      ? {
          name: project.name,
          image: await this.pictures.project(project),
          updateTitle: project.latestUpdate?.title ?? null,
        }
      : null;
  }

  /**
   * Members the card counts who share their profile publicly, those in one of
   * the member's groups first.
   */
  private async faces(params: {
    userId: number;
    formId: number;
  }): Promise<Face[]> {
    const own = await this.formLinks.findActionByFormId(params.formId);
    const members = await this.dataSource.query<
      { id: number; profilePicture: string; name: string }[]
    >(
      `SELECT u.id, u."profilePicture", u.name
       FROM "user" u
       WHERE ${sqlPublicFace("u")}
         AND u.id IN (
           SELECT other."userId"
           FROM ${sqlCoCompletions({ userId: "$1", exceptActionId: "$3" })}
         )
       ORDER BY EXISTS (
           SELECT 1 FROM community_users_user a
           JOIN community_users_user b ON b."communityId" = a."communityId"
           WHERE a."userId" = $1 AND b."userId" = u.id
         ) DESC, u.id
       LIMIT $2`,
      [params.userId, FACES, own?.id ?? null],
    );
    return await Promise.all(
      members.map(async ({ id, profilePicture, name }) => ({
        id,
        name,
        photo: await this.pictures.load({ src: profilePicture, size: 128 }),
      })),
    );
  }
}

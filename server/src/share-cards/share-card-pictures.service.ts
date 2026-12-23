import { isUploadKey } from "@alliance/common/image-src";
import { CoverKind, updateCovers } from "@alliance/common/update-covers";
import { videoPosterUrl } from "@alliance/common/video-src";
import { Injectable, Logger } from "@nestjs/common";
import type { ActionCardDto } from "src/actions/dto/action-card.dto";
import { apiBaseUrl, getImageSource } from "src/images/images.service";
import { embeddableImage } from "./share-card-render";

/** Pictures tried in turn for the project, so one that fails to load doesn't leave the slot empty. */
const PROJECT_PICTURE_TRIES = 3;
const TIMEOUT_MS = 3000;
const KEPT = 300;
/** How long a picture that didn't load is left out before it is tried again. */
const RETRY_AFTER_MS = 60_000;

/** Loads the pictures share cards embed, keeping recent ones, since members' cards share most of them. */
@Injectable()
export class ShareCardPicturesService {
  private readonly logger = new Logger(ShareCardPicturesService.name);
  /** By size and url, oldest first. */
  private readonly kept = new Map<string, Promise<string | null>>();

  /** The picture the project's update card leads with, as the app picks it. */
  async project(project: ActionCardDto): Promise<string | null> {
    const covers = updateCovers({
      cardImage: project.latestUpdate?.cardImage ?? null,
      schema: project.latestUpdate?.schema ?? null,
      actionImage: project.image,
    });
    for (const cover of covers.slice(0, PROJECT_PICTURE_TRIES)) {
      const picture =
        cover.kind === CoverKind.Image
          ? await this.load({ src: cover.src, size: 360, staffUrl: true })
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
  async load(params: {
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
    const key = `${params.size}:${params.url}`;
    const kept = this.kept.get(key);
    if (kept) return kept;
    const loading = this.download(params);
    this.kept.set(key, loading);
    if (this.kept.size > KEPT) {
      const [oldest] = this.kept.keys();
      this.kept.delete(oldest);
    }
    const picture = await loading;
    if (picture === null)
      setTimeout(() => this.kept.delete(key), RETRY_AFTER_MS).unref();
    return picture;
  }

  private async download(params: {
    url: string;
    size: number;
  }): Promise<string | null> {
    const { url, size } = params;
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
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

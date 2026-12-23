import {
  SHARE_CARD_SIZE,
  ShareCardPhoto,
  type ShareCardBackground,
} from "@alliance/common/forms/share-card";
import type { ShareCardText } from "@alliance/common/forms/share-card-text";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement as h, type CSSProperties, type ReactNode } from "react";
import satori from "satori";
import sharp from "sharp";

export type ShareCardContent = {
  memberName: string;
  /** Every image is a data URL, so drawing the card fetches nothing. */
  memberPhoto: string | null;
  text: ShareCardText;
  /** A face without a loaded photo shows its initials. */
  faces: { photo: string | null; name: string }[];
  project: {
    name: string;
    image: string | null;
    updateTitle: string | null;
  } | null;
};

const FONTS = (
  [
    [400, "TTNeoris-Regular"],
    [500, "TTNeoris-Medium"],
    [600, "TTNeoris-DemiBold"],
  ] satisfies [400 | 500 | 600, string][]
).map(([weight, file]) => ({
  name: "TT Neoris",
  data: readFileSync(join(__dirname, "assets", `${file}.ttf`)),
  weight,
  style: "normal" as const,
}));

const asset = (file: string, mime: string) =>
  `data:${mime};base64,${readFileSync(join(__dirname, "assets", file)).toString("base64")}`;

const WORDMARK = asset("wordmark.png", "image/png");

const PHOTOS: Record<ShareCardPhoto, string> = {
  [ShareCardPhoto.Grass]: asset("backgrounds/grass.jpg", "image/jpeg"),
  [ShareCardPhoto.Solar]: asset("backgrounds/solar.jpg", "image/jpeg"),
  [ShareCardPhoto.Leaf]: asset("backgrounds/leaf.jpg", "image/jpeg"),
  [ShareCardPhoto.Circuit]: asset("backgrounds/circuit.jpg", "image/jpeg"),
  [ShareCardPhoto.Print]: asset("backgrounds/print.jpg", "image/jpeg"),
};

const WHITE = "#ffffff";
const MUTED = "rgba(255,255,255,0.72)";
const RULE = "rgba(255,255,255,0.75)";
const INSET = 55;
const INNER_WIDTH = SHARE_CARD_SIZE - INSET * 2;

const div = (style: CSSProperties, ...children: ReactNode[]) =>
  h(
    "div",
    { style: { display: "flex", boxSizing: "border-box", ...style } },
    ...children,
  );

const image = (src: string, style: CSSProperties) =>
  h("img", { src, style: { objectFit: "cover", ...style } });

const ARROW = h(
  "svg",
  { width: 40, height: 30, viewBox: "0 0 40 30", style: { marginLeft: -14 } },
  h("path", {
    d: "M2 15H37M24 2L37 15L24 28",
    stroke: WHITE,
    strokeWidth: 2.6,
    fill: "none",
  }),
);

// Whole pixels, in rows of whole-pixel height below, so both rules land on the
// same pixel grid at full size and at half-size previews and look alike.
const rule = (style: CSSProperties) =>
  div({ height: 2, backgroundColor: RULE, ...style });

/** Text in `**` drawn white and the rest muted; all white when nothing is marked. */
function emphasised(text: string): ReactNode[] {
  const parts = text.split("**");
  if (parts.length === 1) return [text];
  // Satori drops spaces at a span's edges, so they become no-break spaces.
  return parts.map((part, index) =>
    h(
      "span",
      { style: { color: index % 2 === 1 ? WHITE : MUTED } },
      part.replace(/^ | $/g, "\u00a0"),
    ),
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

function memberPhoto(content: ShareCardContent) {
  const frame: CSSProperties = {
    width: 300,
    height: 300,
    borderRadius: 10,
    border: "2px solid rgba(255,255,255,0.85)",
  };
  return content.memberPhoto
    ? image(content.memberPhoto, frame)
    : div(
        {
          ...frame,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "rgba(255,255,255,0.16)",
          fontSize: 120,
          fontWeight: 500,
        },
        initials(content.memberName),
      );
}

function facesRow(faces: ShareCardContent["faces"]) {
  return div(
    { marginRight: 14 },
    ...faces.map((face, index) => {
      const frame: CSSProperties = {
        width: 28,
        height: 42,
        borderRadius: 3,
        marginLeft: index === 0 ? 0 : -2,
        border: "1.5px solid #ffffff",
      };
      return face.photo
        ? image(face.photo, frame)
        : div(
            {
              ...frame,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "rgba(255,255,255,0.3)",
              fontSize: 13,
              fontWeight: 600,
            },
            initials(face.name).slice(0, 1),
          );
    }),
  );
}

const PICTURE: CSSProperties = { width: 177, height: 177, borderRadius: 4 };
const PANEL_PADDING = 36;
const PANEL_GAP = 42;
const PANEL_TEXT_WIDTH = INNER_WIDTH - PANEL_PADDING * 2 - PANEL_GAP - 177;

/** Cut to `lines` with an ellipsis. */
const clamped = (lines: number, style: CSSProperties, text: string) =>
  h(
    "div",
    {
      style: {
        display: "block",
        width: PANEL_TEXT_WIDTH,
        overflow: "hidden",
        textOverflow: "ellipsis",
        lineClamp: lines,
        ...style,
      },
    },
    text,
  );

/** Where the project's picture goes when it has none or it didn't load. */
const PICTURE_PLACEHOLDER = div(
  {
    ...PICTURE,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#e4e4e7",
  },
  h(
    "svg",
    {
      width: 64,
      height: 64,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "#a1a1aa",
      strokeWidth: 2,
      strokeLinecap: "round",
      strokeLinejoin: "round",
    },
    h("rect", { width: 18, height: 18, x: 3, y: 3, rx: 2 }),
    h("circle", { cx: 9, cy: 9, r: 2 }),
    h("path", { d: "m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" }),
  ),
);

function projectCard(project: NonNullable<ShareCardContent["project"]>) {
  return div(
    {
      width: INNER_WIDTH,
      height: 250,
      alignItems: "center",
      gap: PANEL_GAP,
      padding: `0 ${PANEL_PADDING}px`,
      borderRadius: 15,
      backgroundColor: "#f7f7f7",
      color: "#141414",
    },
    project.image ? image(project.image, PICTURE) : PICTURE_PLACEHOLDER,
    div(
      { flexDirection: "column", gap: 6 },
      project.updateTitle
        ? clamped(1, { fontSize: 40, lineHeight: 1.3 }, project.name)
        : null,
      clamped(
        2,
        { fontSize: 46, fontWeight: 600, lineHeight: 1.3, letterSpacing: -0.4 },
        project.updateTitle ?? project.name,
      ),
    ),
  );
}

const LAYER: CSSProperties = {
  position: "absolute",
  top: 0,
  left: 0,
  width: SHARE_CARD_SIZE,
  height: SHARE_CARD_SIZE,
};

const ROOT: CSSProperties = {
  position: "relative",
  width: SHARE_CARD_SIZE,
  height: SHARE_CARD_SIZE,
  color: WHITE,
  fontFamily: "TT Neoris",
};

const backdrop = ({ color, photo }: ShareCardBackground) =>
  div(
    { ...ROOT, backgroundColor: color },
    photo ? image(PHOTOS[photo], LAYER) : null,
    photo ? div({ ...LAYER, backgroundColor: color, opacity: 0.8 }) : null,
  );

function foreground(content: ShareCardContent) {
  const { text, project } = content;
  return div(
    { ...ROOT, flexDirection: "column", alignItems: "center" },
    image(WORDMARK, {
      marginTop: 60,
      width: 298,
      height: 37,
      objectFit: "contain",
    }),
    div({ marginTop: 91 }, memberPhoto(content)),
    div(
      { marginTop: 24, fontSize: 62, fontWeight: 500, letterSpacing: -0.6 },
      content.memberName,
    ),
    div(
      { marginTop: 4, fontSize: 48, lineHeight: 1.23, letterSpacing: -0.4 },
      ...emphasised(text.headline),
    ),
    text.caption
      ? div(
          {
            alignItems: "center",
            fontSize: 48,
            lineHeight: 1.23,
            letterSpacing: -0.4,
          },
          content.faces.length > 0 ? facesRow(content.faces) : null,
          ...emphasised(text.caption),
        )
      : null,
    div({ flex: 1 }),
    project
      ? div(
          {
            width: INNER_WIDTH,
            height: 50,
            alignItems: "center",
            gap: 20,
            marginBottom: 20,
          },
          div({ fontSize: 40, letterSpacing: -0.3 }, text.projectLabel),
          rule({ flex: 1 }),
        )
      : null,
    project ? projectCard(project) : null,
    div(
      {
        width: INNER_WIDTH,
        height: 50,
        alignItems: "center",
        gap: 26,
        marginTop: 18,
        marginBottom: 32,
      },
      rule({ flex: 1 }),
      div({ fontSize: 42, letterSpacing: -0.3 }, text.callToAction),
      ARROW,
    ),
  );
}

async function draw(node: ReactNode, size: number) {
  const svg = await satori(node, {
    width: SHARE_CARD_SIZE,
    height: SHARE_CARD_SIZE,
    fonts: FONTS,
  });
  const { data, info } = await sharp(Buffer.from(svg))
    .resize(size)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    input: data,
    raw: { width: info.width, height: info.height, channels: info.channels },
  };
}

/** Drawn once each, since a photo takes longer to draw than the rest of the card. */
const backdrops = new Map<string, ReturnType<typeof draw>>();

function drawnBackdrop(background: ShareCardBackground, size: number) {
  const key = `${size}:${background.color}:${background.photo ?? ""}`;
  const drawn = backdrops.get(key) ?? draw(backdrop(background), size);
  backdrops.set(key, drawn);
  drawn.catch(() => backdrops.delete(key));
  return drawn;
}

export enum ShareCardImage {
  Png = "png",
  /** A fraction of the PNG's size, for a card shown to its member. */
  Jpeg = "jpeg",
}

/** The card as a square image, `size` pixels a side. */
export async function renderShareCard(params: {
  content: ShareCardContent;
  background: ShareCardBackground;
  size?: number;
  format?: ShareCardImage;
}): Promise<Buffer> {
  const {
    content,
    background,
    size = SHARE_CARD_SIZE,
    format = ShareCardImage.Png,
  } = params;
  const [behind, card] = await Promise.all([
    drawnBackdrop(background, size),
    draw(foreground(content), size),
  ]);
  const composed = sharp(behind.input, { raw: behind.raw })
    .composite([card])
    .removeAlpha();
  switch (format) {
    case ShareCardImage.Png:
      return composed.png().toBuffer();
    case ShareCardImage.Jpeg:
      return composed
        .jpeg({ quality: 88, chromaSubsampling: "4:4:4" })
        .toBuffer();
    default:
      throw new Error(`unknown image format: ${format satisfies never}`);
  }
}

/** An image as a small data URL the card can embed, or null when it can't be read. */
export async function embeddableImage(params: {
  bytes: Buffer;
  size: number;
}): Promise<string | null> {
  try {
    const jpeg = await sharp(params.bytes)
      .resize(params.size, params.size, { fit: "cover" })
      .jpeg({ quality: 85 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return null;
  }
}

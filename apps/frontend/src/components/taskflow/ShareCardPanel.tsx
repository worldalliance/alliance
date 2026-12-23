import type { ShareCard } from "@alliance/common/forms/share-card";
import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import {
  PreviewStatus,
  SHARE_CARD_FAILED,
  SHARE_CARD_LOADING,
  SHARE_FAILED,
  SHARE_HINT,
  SHARE_HINT_COPIED,
  type ShareCardPreview,
  useShareCard,
} from "@alliance/shared/forms/useShareCard";
import { cn } from "@alliance/shared/styles/util";
import { copyToClipboard } from "@alliance/sharedweb/lib/clipboard";
import Button, { ButtonColor } from "@alliance/sharedweb/ui/Button";
import { Check, Link } from "lucide-react";
import { useState } from "react";
import FlowButton from "./FlowButton";

function PreviewSlide({
  preview,
  color,
}: {
  preview: ShareCardPreview;
  color: string;
}) {
  switch (preview.status) {
    case PreviewStatus.Loading:
      return (
        <div
          className="flex aspect-square w-full animate-pulse items-center justify-center rounded-lg text-white motion-reduce:animate-none"
          style={{ backgroundColor: color }}
        >
          {SHARE_CARD_LOADING}
        </div>
      );
    case PreviewStatus.Ready:
      return (
        <img
          src={preview.image}
          alt="Your card"
          className="aspect-square w-full rounded-lg"
        />
      );
    case PreviewStatus.Failed:
      return (
        <div className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-lg border border-zinc-200 p-4 text-zinc-800">
          <p role="status">{SHARE_CARD_FAILED}</p>
          <Button color={ButtonColor.Grey} size="small" onClick={preview.retry}>
            Try again
          </Button>
        </div>
      );
    default:
      throw new Error(`unknown preview status: ${preview satisfies never}`);
  }
}

/**
 * The member's card, sized to the space its parent gives it, with the link to
 * copy and what to do with it beneath, so both stay on screen.
 */
export default function ShareCardPanel({
  formId,
  card,
  className,
}: {
  formId: number;
  card: ShareCard;
  className?: string;
}) {
  const state = useShareCard({ formId, card });
  const [copied, setCopied] = useState<boolean>();

  return (
    <section
      aria-label="Your card"
      className={cn("flex min-h-0 flex-col gap-3", className)}
    >
      <div className="min-h-32 flex-1 [container-type:size]">
        <div className="flex h-full items-center justify-center">
          <div className="w-[min(100cqw,100cqh,28rem)]">
            <PreviewSlide
              preview={state.preview}
              color={state.background.color}
            />
          </div>
        </div>
      </div>
      {/* The longer hint holds the space, so the card keeps its size once copied. */}
      <div className="grid text-center text-sm text-zinc-600">
        <p aria-hidden className="invisible col-start-1 row-start-1">
          {SHARE_HINT}
        </p>
        <p role="status" className="col-start-1 row-start-1">
          {copied ? SHARE_HINT_COPIED : SHARE_HINT}
        </p>
      </div>
      <FlowButton
        kind={FlowButtonKind.Primary}
        className={cn("w-full", copied && "bg-green hover:bg-green")}
        iconLeft={copied ? Check : Link}
        loading={state.sharing}
        onClick={() =>
          // Given the promise, so Safari copies inside the click.
          void copyToClipboard(state.share().then((shared) => shared.url)).then(
            setCopied,
          )
        }
      >
        {copied ? "Copied!" : "Copy link"}
      </FlowButton>
      {copied === false && (
        <p role="alert" className="text-center text-sm text-zinc-900">
          {SHARE_FAILED}
        </p>
      )}
    </section>
  );
}

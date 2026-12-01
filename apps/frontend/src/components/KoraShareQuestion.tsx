import { KoraShareChoice } from "@alliance/common/kora";
import type { KoraShareDto } from "@alliance/shared/client";
import { KORA_SHARE_COPY } from "@alliance/shared/lib/koraAction";
import Button, { ButtonColor } from "@alliance/sharedweb/ui/Button";
import { useId, useState } from "react";
import { href, Link } from "react-router";
import { z } from "zod";
import {
  useChooseKoraShare,
  useKoraActionShare,
} from "./projects/safer-chatbots-for-children-26/useKoraShare";
import { PRIVACY_SECTION_ID } from "./settings/KoraSharedList";

const LABELS: Record<KoraShareChoice, string> = {
  [KoraShareChoice.None]: KORA_SHARE_COPY.none,
  [KoraShareChoice.Ages]: KORA_SHARE_COPY.ages,
  [KoraShareChoice.Topics]: KORA_SHARE_COPY.topics,
  [KoraShareChoice.Bench]: KORA_SHARE_COPY.bench,
};

const preview = (share: KoraShareDto, choice: KoraShareChoice) => {
  switch (choice) {
    case KoraShareChoice.None:
      return null;
    case KoraShareChoice.Ages:
      return share.previews.ages;
    case KoraShareChoice.Topics:
      return share.previews.topics;
    case KoraShareChoice.Bench:
      return share.previews.bench;
    default:
      throw new Error(`unknown share choice: ${choice satisfies never}`);
  }
};

/** Renders nothing when there is no finished review to share. */
export default function KoraShareQuestion({ actionId }: { actionId: number }) {
  const name = useId();
  const legendId = useId();
  const query = useKoraActionShare(actionId);
  const [picked, setPicked] = useState<KoraShareChoice | null>(null);
  const save = useChooseKoraShare();

  if (query.isPending) return null;
  if (query.isError) {
    return (
      <p role="alert" className="mt-6 text-red-600">
        {KORA_SHARE_COPY.loadFailed}
      </p>
    );
  }
  const share = query.data.share;
  if (!share) return null;
  const saved = z.enum(KoraShareChoice).parse(share.choice);
  const choice = picked ?? saved;

  return (
    <form
      className="mt-8"
      onSubmit={(event) => {
        event.preventDefault();
        if (!save.isPending) {
          save.mutate(
            { actionId, choice },
            { onSuccess: () => setPicked(null) },
          );
        }
      }}
    >
      <fieldset aria-labelledby={legendId}>
        <legend id={legendId} className="text-lg font-semibold text-zinc-900">
          {KORA_SHARE_COPY.question}
        </legend>
        <div className="mt-3 space-y-3">
          {Object.values(KoraShareChoice).map((option) => {
            const statement = preview(share, option);
            return (
              <label key={option} className="flex items-start gap-2">
                <input
                  type="radio"
                  name={name}
                  value={option}
                  checked={choice === option}
                  onChange={() => setPicked(option)}
                  className="mt-1 h-4 w-4 shrink-0 accent-green"
                />
                <span>
                  <span className="font-medium text-zinc-900">
                    {LABELS[option]}
                  </span>
                  {statement && (
                    <span className="block text-zinc-600">“{statement}”</span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <p className="mt-3 text-sm text-zinc-600">
        {KORA_SHARE_COPY.privacyBefore}
        <Link
          to={`${href("/settings")}#${PRIVACY_SECTION_ID}`}
          className="text-link"
        >
          {KORA_SHARE_COPY.privacyLink}
        </Link>
        .
      </p>
      <div className="mt-4 flex items-center gap-3">
        <Button
          type="submit"
          color={ButtonColor.Green}
          aria-disabled={save.isPending}
          className="aria-disabled:opacity-60"
        >
          {KORA_SHARE_COPY.save}
        </Button>
        <p role="status" className="text-sm text-zinc-700">
          {save.isSuccess && picked === null
            ? saved === KoraShareChoice.None
              ? KORA_SHARE_COPY.notShared
              : KORA_SHARE_COPY.saved
            : ""}
        </p>
      </div>
      {save.isError && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {KORA_SHARE_COPY.saveFailed}
        </p>
      )}
    </form>
  );
}

import type { RadioField } from "@alliance/common/forms/form-schema";
import { useActionCardOutput } from "@alliance/shared/forms/useActionCards";
import {
  coverImageUrl,
  useUpdateCardContent,
  type UpdateCardData,
} from "@alliance/shared/lib/actionUpdateCard";
import { ClipboardList, Layers } from "lucide-react";
import { Link } from "react-router";
import { getApiUrl } from "../lib/config";
import { RenderLabel } from "./fieldParts";

/** The project a member picked, as an output view shows it: a link to its page. */
export function ActionCardOutput({
  field,
  value,
  hideLabel,
}: {
  field: RadioField;
  value: unknown;
  hideLabel?: boolean;
}) {
  const update = useActionCardOutput(field, value);
  if (!update) return null;
  return (
    <div className="space-y-2">
      <RenderLabel field={field} isOutputView hideLabel={hideLabel} />
      <OutputCard update={update} />
    </div>
  );
}

function OutputCard({ update }: { update: UpdateCardData }) {
  const { tiles, markFailed } = useUpdateCardContent(update);
  const cover = tiles[0];
  const src = cover && coverImageUrl({ cover, apiUrl: getApiUrl() });
  return (
    <Link
      to={`/actions/${update.actionId}`}
      onClick={(event) => event.stopPropagation()}
      className="group flex overflow-hidden rounded-md border border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50"
    >
      <div className="relative min-h-28 w-28 shrink-0 bg-zinc-100 sm:w-40">
        {src ? (
          <img
            src={src}
            alt=""
            loading="lazy"
            onError={() => markFailed(cover.src)}
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-zinc-400">
            <ClipboardList size={32} aria-hidden />
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 p-4">
        <p className="flex min-w-0 items-center gap-1.5 text-sm font-medium text-zinc-500">
          <Layers size={16} className="shrink-0" aria-hidden />
          <span className="truncate">{update.actionName}</span>
        </p>
        <p className="text-base font-semibold leading-snug text-zinc-900 group-hover:underline">
          {update.title}
        </p>
      </div>
    </Link>
  );
}

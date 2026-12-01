import { KoraShareChoice } from "@alliance/common/kora";
import { KORA_SHARE_COPY } from "@alliance/shared/lib/koraAction";
import Button, { ButtonColor } from "@alliance/sharedweb/ui/Button";
import { useId } from "react";
import { href, Link } from "react-router";
import {
  useChooseKoraShare,
  useKoraShares,
} from "../projects/safer-chatbots-for-children-26/useKoraShare";

export const PRIVACY_SECTION_ID = "privacy";

/** Renders nothing until the member has shared a statement. */
export default function KoraSharedList() {
  const headingId = useId();
  const query = useKoraShares();
  const remove = useChooseKoraShare();

  if (query.isPending) return null;
  if (query.isError) {
    return (
      <p role="alert" className="mt-4 text-red-600">
        {KORA_SHARE_COPY.loadFailed}
      </p>
    );
  }
  if (query.data.items.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="mt-6">
      <h3 id={headingId} className="font-medium">
        {KORA_SHARE_COPY.listHeading}
      </h3>
      <p className="text-zinc-500 text-sm mt-0.5">
        {KORA_SHARE_COPY.listIntro}
      </p>
      <ul className="mt-3 flex flex-col divide-y divide-zinc-200 border-y border-zinc-200">
        {query.data.items.map((item) => (
          <li
            key={item.actionId}
            className="flex flex-row gap-x-4 items-start justify-between py-3"
          >
            <div>
              <p className="mb-0 text-zinc-900">“{item.statement}”</p>
              <p className="text-zinc-500 text-sm mt-0.5">
                {KORA_SHARE_COPY.onAction}{" "}
                <Link
                  to={href("/actions/:id", { id: String(item.actionId) })}
                  className="text-link"
                >
                  {item.actionName}
                </Link>
              </p>
            </div>
            <Button
              size="small"
              color={ButtonColor.White}
              aria-disabled={remove.isPending}
              className="aria-disabled:opacity-60 shrink-0"
              aria-label={`${KORA_SHARE_COPY.remove}: ${item.statement}`}
              onClick={() => {
                if (!remove.isPending) {
                  remove.mutate({
                    actionId: item.actionId,
                    choice: KoraShareChoice.None,
                  });
                }
              }}
            >
              {KORA_SHARE_COPY.remove}
            </Button>
          </li>
        ))}
      </ul>
      {remove.isError && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {KORA_SHARE_COPY.removeFailed}
        </p>
      )}
    </section>
  );
}

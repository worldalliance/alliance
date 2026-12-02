import { cn } from "@alliance/shared/styles/util";
import Button, { ButtonColor } from "@alliance/sharedweb/ui/Button";
import { LoaderCircle } from "lucide-react";
import { useEffect, useRef } from "react";
import {
  closeKoraWebView,
  closeKoraWebViewNow,
  KORA_CLOSE_STATUS_ATTR,
  KoraCloseState,
  useKoraCloseState,
} from "../../../lib/koraWebView";
import { REVIEW_COPY } from "./copy";

/**
 * What closing the review in the mobile app waits on. Place it first in the
 * page's flow, so it covers nothing and is read first; the freeze leaves it out.
 */
export function KoraWebViewCloseStatus() {
  const state = useKoraCloseState();
  const retry = useRef<HTMLButtonElement>(null);
  const { message, failed } = (() => {
    switch (state) {
      case KoraCloseState.Idle:
      case KoraCloseState.Saving:
      case KoraCloseState.Closed:
        return { message: null, failed: false };
      case KoraCloseState.SavingSlow:
        return {
          message: (
            <>
              <LoaderCircle
                className="size-5 motion-safe:animate-spin"
                aria-hidden
              />
              {REVIEW_COPY.savingBeforeClose}
            </>
          ),
          failed: false,
        };
      case KoraCloseState.Failed:
        return { message: REVIEW_COPY.notSavedBeforeClose, failed: true };
      default:
        throw new Error(`unknown close state: ${state satisfies never}`);
    }
  })();
  // The focused X or the page behind it went inert while saving.
  useEffect(() => {
    if (failed) retry.current?.focus();
  }, [failed]);
  return (
    <div
      {...{ [KORA_CLOSE_STATUS_ATTR]: "" }}
      className={cn(
        message &&
          "flex flex-wrap items-center gap-3 border-b border-zinc-200 bg-white px-5 py-3",
      )}
    >
      {/* Mounted while empty, so screen readers announce what it later says. */}
      <p role="status" className="flex items-center gap-2">
        {message}
      </p>
      {failed && (
        <div className="flex gap-3">
          <Button
            ref={retry}
            color={ButtonColor.Black}
            onClick={() => void closeKoraWebView()}
          >
            {REVIEW_COPY.retrySave}
          </Button>
          <Button color={ButtonColor.White} onClick={closeKoraWebViewNow}>
            {REVIEW_COPY.closeAnyway}
          </Button>
        </div>
      )}
    </div>
  );
}

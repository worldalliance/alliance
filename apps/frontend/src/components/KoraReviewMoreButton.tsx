import { GENERIC_FAILURE } from "@alliance/common/errorMessage";
import { KORA_REVIEW_PATH } from "@alliance/common/kora";
import { KORA_ACTION_COPY } from "@alliance/shared/lib/koraAction";
import {
  type KoraReviewMore,
  useKoraReviewMore,
} from "@alliance/shared/lib/useKoraReviewMore";
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router";
import FlowButton, { FlowButtonKind } from "./taskflow/FlowButton";

export function useWebKoraReviewMore(params: {
  actionId: number;
  enabled: boolean;
}): KoraReviewMore {
  const navigate = useNavigate();
  return useKoraReviewMore({
    ...params,
    onStarted: () => void navigate(KORA_REVIEW_PATH),
  });
}

/** Offered once a member's Kora review action is done, while there is more for them to review. */
export default function KoraReviewMoreButton({
  more,
  kind,
  className,
}: {
  more: KoraReviewMore;
  kind: FlowButtonKind;
  className?: string;
}) {
  if (!more.available) return null;
  return (
    <div className={className}>
      <FlowButton
        kind={kind}
        className="w-full"
        loading={more.pending}
        onClick={more.start}
        iconRight={ArrowRight}
      >
        {KORA_ACTION_COPY.reviewMore}
      </FlowButton>
      {more.failed && (
        <p role="alert" className="mt-2 text-sm text-red-800">
          {GENERIC_FAILURE}
        </p>
      )}
    </div>
  );
}

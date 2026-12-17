import { taskFlow } from "@alliance/shared/lib/copy";
import { ArrowRight, Share } from "lucide-react";
import FlowButton, { FlowButtonKind } from "./FlowButton";

/** The buttons at the right of a completion screen's header. */
export default function CompletionActions({
  onInvite,
  onOpenTaskPage,
}: {
  /** Null for a guest, who has no one to invite. */
  onInvite: (() => void) | null;
  onOpenTaskPage: () => void;
}) {
  return (
    <>
      {onInvite ? (
        <FlowButton
          kind={FlowButtonKind.Icon}
          onClick={onInvite}
          aria-label={taskFlow.inviteFriend}
          title={taskFlow.inviteFriend}
        >
          <Share size={20} aria-hidden />
        </FlowButton>
      ) : null}
      <FlowButton
        kind={FlowButtonKind.Icon}
        onClick={onOpenTaskPage}
        aria-label={taskFlow.taskDetails}
      >
        <ArrowRight size={20} aria-hidden />
      </FlowButton>
    </>
  );
}

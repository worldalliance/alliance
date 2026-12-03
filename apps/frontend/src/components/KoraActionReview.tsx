import { KoraReviewPhase } from "@alliance/common/kora";
import { taskFlow } from "@alliance/shared/lib/copy";
import { KORA_ACTION_COPY } from "@alliance/shared/lib/koraAction";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { useKoraActionWithdraw } from "@alliance/shared/lib/useKoraActionWithdraw";
import { useKoraReviewMore } from "@alliance/shared/lib/useKoraReviewMore";
import { cn } from "@alliance/shared/styles/util";
import { WithdrawalModal } from "@alliance/sharedweb/forms/WithdrawalMenu";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import { useQueryClient } from "@tanstack/react-query";
import { Check, ListTodo } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { z } from "zod";
import { useAuth } from "../lib/AuthContext";
import { useKoraActiveTime } from "../lib/useKoraActiveTime";
import KoraActionIntro, { koraIntroSeen } from "./KoraActionIntro";
import KoraActionOutput from "./KoraActionOutput";
import KoraReviewMoreButton from "./KoraReviewMoreButton";
import { REVIEW_COPY } from "./projects/safer-chatbots-for-children-26/copy";
import { KoraAssignmentReview } from "./projects/safer-chatbots-for-children-26/KoraReviewTool";
import {
  useKoraActionReview,
  useKoraReview,
} from "./projects/safer-chatbots-for-children-26/useKoraReview";
import FlowButton, { FlowButtonKind } from "./taskflow/FlowButton";
import TaskFlowHeader from "./taskflow/TaskFlowHeader";
import { FLOW_COLUMN, TaskFlowPage } from "./taskflow/TaskFlowScreen";

type ReviewProps = {
  actionId: number;
  onClose: () => void;
  /** Null where closing returns to the action instead. */
  onViewTasks: (() => void) | null;
  /** Leaves the review once the member has withdrawn from the action. */
  onWithdrawn: () => void;
  /** Opens on the extra review `POST kora/review/more` started, instead of the action's own. */
  extra?: boolean;
};

/**
 * A Kora review action's task, filling the container it's in, such as the task panel or the mobile app's WebView.
 * Its intro pages show first until the member has read them, and again from the review's Info button.
 */
export default function KoraActionReview(props: ReviewProps) {
  const userId = useAuth().user?.id;
  if (userId === undefined) {
    throw new Error("A Kora review opened with no member signed in");
  }
  const reader = { userId, actionId: props.actionId };
  const [intro, setIntro] = useState(() => !koraIntroSeen(reader));
  const reviewRef = useRef<HTMLDivElement>(null);
  return (
    <>
      {intro && (
        <KoraActionIntro
          reader={reader}
          onDone={() => {
            setIntro(false);
            requestAnimationFrame(() =>
              reviewRef.current
                ?.querySelector<HTMLElement>("[data-kora-info]")
                ?.focus(),
            );
          }}
        />
      )}
      {/* Hidden rather than unmounted, so the review keeps unsaved answers while the intro is open. */}
      <div ref={reviewRef} className={intro ? "hidden" : "contents"}>
        <Review {...props} introOpen={intro} onInfo={() => setIntro(true)} />
      </div>
    </>
  );
}

function Review({
  actionId,
  onClose,
  onViewTasks,
  onWithdrawn,
  onInfo,
  introOpen,
  ...props
}: ReviewProps & { onInfo: () => void; introOpen: boolean }) {
  const queryClient = useQueryClient();
  const [extra, setExtra] = useState(props.extra ?? false);
  const actionReview = useKoraActionReview({ actionId, enabled: !extra });
  const extraReview = useKoraReview(extra);
  const query = extra ? extraReview.query : actionReview;
  const withdrawal = useKoraActionWithdraw({ actionId, onWithdrawn });
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  // Asked once the review is over, so the answer counts the review just finished.
  const more = useKoraReviewMore({
    actionId,
    enabled:
      query.data !== undefined &&
      query.data.phase !== KoraReviewPhase.Reviewing,
    onStarted: () => {
      setExtra(true);
      void extraReview.refresh();
    },
  });
  // Time reading the intro isn't review time.
  useKoraActiveTime(introOpen ? null : (query.data?.assignment?.id ?? null));

  const page = (children: ReactNode, footer?: ReactNode) => (
    <>
      <div className="pt-4">
        <TaskFlowHeader
          onClose={onClose}
          disabled={false}
          progressSaved={false}
          onWithdraw={null}
        />
      </div>
      <TaskFlowPage footer={footer}>{children}</TaskFlowPage>
    </>
  );
  if (query.isPending) {
    return page(
      <div className={cn(FLOW_COLUMN, "flex justify-center py-12")}>
        <Spinner />
      </div>,
    );
  }
  if (query.isError) {
    return page(
      <p role="alert" className="text-red-500">
        {REVIEW_COPY.loadFailed}
      </p>,
    );
  }
  const done = (note?: ReactNode) =>
    page(
      <>
        <h1 className="pt-4 text-4xl font-semibold text-green">
          {taskFlow.complete}
        </h1>
        {note && <p className="mt-3 text-base text-zinc-900">{note}</p>}
        <KoraActionOutput actionId={actionId} shareToggle className="mt-6" />
      </>,
      <>
        <FlowButton
          kind={
            more.available ? FlowButtonKind.Secondary : FlowButtonKind.Primary
          }
          onClick={onViewTasks ?? onClose}
          iconLeft={onViewTasks ? ListTodo : Check}
        >
          {onViewTasks ? taskFlow.viewTasks : taskFlow.done}
        </FlowButton>
        <KoraReviewMoreButton more={more} kind={FlowButtonKind.Primary} />
      </>,
    );
  const state = query.data;
  const phase = z.enum(KoraReviewPhase).parse(state.phase);
  switch (phase) {
    case KoraReviewPhase.Reviewing:
      return (
        <>
          {withdrawal.error && (
            <p role="alert" className="bg-red-50 px-5 py-3 text-red-800">
              {withdrawal.error}
            </p>
          )}
          <KoraAssignmentReview
            state={state}
            onClose={onClose}
            onInfo={onInfo}
            onWithdraw={extra ? undefined : () => setWithdrawOpen(true)}
            onComplete={() =>
              extra
                ? void extraReview.refresh()
                : void queryClient.invalidateQueries({
                    queryKey: queryKeys.koraActionReview(actionId),
                  })
            }
          />
          <WithdrawalModal
            open={withdrawOpen}
            onClose={() => setWithdrawOpen(false)}
            disabled={withdrawal.pending}
            onWithdraw={(choice) => void withdrawal.withdraw(choice)}
          />
        </>
      );
    case KoraReviewPhase.Finished:
      return done();
    case KoraReviewPhase.NoneLeft:
    case KoraReviewPhase.NotActive:
      // A member's extra review ends in NoneLeft, the task done before it.
      return done(extra ? undefined : KORA_ACTION_COPY.noneLeft);
    default:
      throw new Error(`unknown phase: ${phase satisfies never}`);
  }
}

import { KoraReviewPhase } from "@alliance/common/kora";
import { taskFlow } from "@alliance/shared/lib/copy";
import { KORA_ACTION_COPY } from "@alliance/shared/lib/koraAction";
import { koraIntroSeenKey } from "@alliance/shared/lib/koraIntro";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { useKoraActionWithdraw } from "@alliance/shared/lib/useKoraActionWithdraw";
import { useKoraReviewMore } from "@alliance/shared/lib/useKoraReviewMore";
import {
  leadsHome,
  NoNextTask,
  type OfferedTask,
} from "@alliance/shared/lib/useNextTask";
import { useReportReady } from "@alliance/shared/lib/useTaskFlowSource";
import { cn } from "@alliance/shared/styles/util";
import { WithdrawalModal } from "@alliance/sharedweb/forms/WithdrawalMenu";
import { useMediaQuery } from "@alliance/sharedweb/lib/useMediaQuery";
import { useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { z } from "zod";
import { useAuth } from "../lib/AuthContext";
import { useKoraActiveTime } from "../lib/useKoraActiveTime";
import KoraIntroGate from "./KoraActionIntro";
import KoraActionOutput from "./KoraActionOutput";
import KoraWrapUpGate from "./KoraActionWrapUp";
import KoraReviewLoading from "./KoraReviewLoading";
import KoraReviewMoreButton from "./KoraReviewMoreButton";
import { REVIEW_COPY } from "./projects/safer-chatbots-for-children-26/copy";
import { KoraAssignmentReview } from "./projects/safer-chatbots-for-children-26/KoraReviewTool";
import {
  useKoraActionReview,
  useKoraReview,
} from "./projects/safer-chatbots-for-children-26/useKoraReview";
import FlowButton, { FlowButtonKind } from "./taskflow/FlowButton";
import NextTaskCard from "./taskflow/NextTaskCard";
import OverTasksHome, { SWEPT_SHADOW } from "./taskflow/OverTasksHome";
import { WIDE_QUERY } from "./taskflow/TaskFlowComplete";
import TaskFlowHeader from "./taskflow/TaskFlowHeader";
import { TaskFlowPage } from "./taskflow/TaskFlowScreen";

type ReviewProps = {
  actionId: number;
  onClose: () => void;
  /** Leaves the review once the member has withdrawn from the action. */
  onWithdrawn: () => void;
  /** Opens on the extra review `POST kora/review/more` started, instead of the action's own. */
  extra?: boolean;
  /** The member's next task, offered once the review is over. */
  next: OfferedTask | NoNextTask;
  /** Told true as the completion screen shows, after any wrap-up, and false as it goes. Referentially stable. */
  onOver: (over: boolean) => void;
  /** Takes the member to their tasks page from the card shown when none are left. */
  onGoHome: () => void;
  /** Called once the member has seen the intro. */
  onIntroSeen?: () => void;
  /** Set in the mobile app's WebView, beneath which the app draws the page the card leads to: whether it has. */
  appBelow?: { ready: boolean };
};

const BUTTONS_BELOW_WITHOUT_CARD: Record<NoNextTask, boolean> = {
  [NoNextTask.NoneLeft]: false,
  [NoNextTask.Pending]: false,
  [NoNextTask.NotOffered]: true,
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
  return (
    <KoraIntroGate
      seenKey={koraIntroSeenKey.member({ userId, actionId: props.actionId })}
      introActionId={props.actionId}
    >
      {(intro) => (
        <Review
          {...props}
          userId={userId}
          introOpen={intro.open}
          onInfo={intro.show}
          infoHidden={intro.infoHidden}
        />
      )}
    </KoraIntroGate>
  );
}

function WhileShown({ report }: { report: (shown: boolean) => void }) {
  useEffect(() => {
    report(true);
    return () => report(false);
  }, [report]);
  return null;
}

function Review({
  actionId,
  userId,
  onClose,
  onWithdrawn,
  onInfo,
  infoHidden,
  introOpen,
  next,
  onOver,
  onGoHome,
  onIntroSeen,
  appBelow,
  ...props
}: ReviewProps & {
  userId: number;
  onInfo: () => void;
  infoHidden: boolean;
  introOpen: boolean;
}) {
  const queryClient = useQueryClient();
  const surface = useRef<HTMLDivElement>(null);
  const wide = useMediaQuery(WIDE_QUERY);
  const [extra, setExtra] = useState(props.extra ?? false);
  const actionReview = useKoraActionReview({ actionId, enabled: !extra });
  const extraReview = useKoraReview(extra);
  const query = extra ? extraReview.query : actionReview;
  const withdrawal = useKoraActionWithdraw({ actionId, onWithdrawn });
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const over =
    query.data !== undefined && query.data.phase !== KoraReviewPhase.Reviewing;
  useReportReady(!introOpen, onIntroSeen);
  const [homeReady, setHomeReady] = useState(false);
  // Asked once the review is over, so the answer counts the review just finished.
  const more = useKoraReviewMore({
    actionId,
    enabled: over,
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
  if (query.isPending) return <KoraReviewLoading onClose={onClose} />;
  if (query.isError) {
    return page(
      <p role="alert" className="text-red-500">
        {REVIEW_COPY.loadFailed}
      </p>,
    );
  }
  const completionScreen = (note?: ReactNode) => {
    const closeButton = (kind: FlowButtonKind) => (
      <FlowButton kind={kind} onClick={onClose} iconLeft={Check}>
        {taskFlow.done}
      </FlowButton>
    );
    const sweeps = leadsHome(next);
    // Without a card coming, the buttons sit at the foot of the page.
    const buttonsBelow =
      typeof next === "string" && BUTTONS_BELOW_WITHOUT_CARD[next];
    const body = (
      <>
        <h1 className="pt-4 text-4xl font-semibold text-green">
          {taskFlow.complete}
        </h1>
        {note && <p className="mt-3 text-base text-zinc-900">{note}</p>}
        {!buttonsBelow ? (
          <div
            className={cn("mt-6 grid gap-x-3", more.available && "grid-cols-2")}
          >
            {closeButton(FlowButtonKind.Secondary)}
            <KoraReviewMoreButton more={more} kind={FlowButtonKind.Secondary} />
          </div>
        ) : null}
        <KoraActionOutput actionId={actionId} shareToggle className="mt-6" />
      </>
    );
    if (buttonsBelow) {
      return page(
        body,
        <>
          {closeButton(
            more.available ? FlowButtonKind.Secondary : FlowButtonKind.Primary,
          )}
          <KoraReviewMoreButton more={more} kind={FlowButtonKind.Primary} />
        </>,
      );
    }
    const offered = typeof next === "object" ? next : null;
    const screen = (
      <div
        ref={surface}
        className={cn(
          "relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white",
          sweeps && SWEPT_SHADOW,
        )}
      >
        {page(body)}
        {offered || sweeps ? (
          <NextTaskCard
            key={offered?.action.id}
            next={offered}
            swipes={!wide}
            surface={surface}
            ready={appBelow ? appBelow.ready : offered !== null || homeReady}
            onOpen={offered ? offered.onOpen : onGoHome}
          />
        ) : null}
      </div>
    );
    if (!sweeps) return screen;
    return appBelow ? (
      <div
        className="relative flex min-h-0 flex-1 flex-col"
        data-reveals-below
        data-reveals-app={appBelow.ready || undefined}
      >
        {screen}
      </div>
    ) : (
      <OverTasksHome
        completedActionId={actionId}
        onReady={() => setHomeReady(true)}
      >
        {screen}
      </OverTasksHome>
    );
  };
  const done = (note?: ReactNode) => (
    <>
      <WhileShown report={onOver} />
      {completionScreen(note)}
    </>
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
            infoHidden={infoHidden}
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
      return extra ? (
        done()
      ) : (
        <KoraWrapUpGate actionId={actionId} userId={userId} frame={page}>
          {done()}
        </KoraWrapUpGate>
      );
    case KoraReviewPhase.NoneLeft:
    case KoraReviewPhase.NotActive:
      // A member's extra review ends in NoneLeft, the task done before it.
      return done(extra ? undefined : KORA_ACTION_COPY.noneLeft);
    default:
      throw new Error(`unknown phase: ${phase satisfies never}`);
  }
}

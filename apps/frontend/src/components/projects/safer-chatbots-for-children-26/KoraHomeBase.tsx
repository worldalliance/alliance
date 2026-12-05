import { KORA_REVIEW_PATH } from "@alliance/common/kora";
import type { ActionDto, KoraHomeDto } from "@alliance/shared/client";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { dueSoonColor } from "@alliance/shared/lib/taskTimeInfo";
import { CardStyle } from "@alliance/shared/styles/card";
import Button, { ButtonColor } from "@alliance/sharedweb/ui/Button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { TaskDue } from "../../../pages/app/TaskTimeInfo";
import { ActionAbout, ActionHeader } from "../../ActionDetails";
import StackedCard from "../../system/StackedCard";
import FlowButton, { FlowButtonKind } from "../../taskflow/FlowButton";
import { HOME_COPY } from "./copy";
import { type Hero, HeroAction, heroOf, showBatchTable } from "./koraHomeHero";
import { KoraUserBatches } from "./KoraUserBatches";
import {
  stopKoraAssignment,
  useCurrentKoraAction,
  useKoraHome,
  useKoraReview,
} from "./useKoraReview";

/** Asks first, since stopping drops the conversation in progress. */
function StopReview({ assignmentId }: { assignmentId: string }) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const stop = useMutation({
    mutationFn: () => stopKoraAssignment(assignmentId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.koraHome() }),
  });
  if (!confirming) {
    return (
      <Button color={ButtonColor.White} onClick={() => setConfirming(true)}>
        {HOME_COPY.stopHere}
      </Button>
    );
  }
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="max-w-2xl text-zinc-700">{HOME_COPY.stopConfirm}</p>
      <div className="flex flex-wrap gap-3">
        <Button
          color={ButtonColor.Black}
          disabled={stop.isPending}
          onClick={() => stop.mutate()}
        >
          {HOME_COPY.stopConfirmButton}
        </Button>
        <Button color={ButtonColor.White} onClick={() => setConfirming(false)}>
          {HOME_COPY.stopCancel}
        </Button>
      </div>
      {stop.isError && (
        <p role="alert" className="text-red-700">
          {HOME_COPY.stopFailed}
        </p>
      )}
    </div>
  );
}

/** The review as the platform's task card, as on an action's page. */
function TaskSection({
  hero,
  totalRanked,
  start,
  starting,
  startFailed,
}: {
  hero: Hero;
  totalRanked: number;
  start: () => void;
  starting: boolean;
  startFailed: boolean;
}) {
  const action = hero.action;
  return (
    <section aria-labelledby="kora-task" className="flex flex-col">
      <h2 id="kora-task" className="text-title-small mb-4">
        {HOME_COPY.task}
      </h2>
      <StackedCard
        top={hero.status && <p className="font-medium">{hero.status}</p>}
        topCardStyle={CardStyle.WhiteBorder}
        bottom={
          <div className="flex flex-col gap-y-4">
            {hero.closesAt && (
              <TaskDue
                date={hero.closesAt}
                color={dueSoonColor(hero.closesAt)}
                absolute
              />
            )}
            {hero.note && <p className="text-zinc-700">{hero.note}</p>}
            {totalRanked > 0 && (
              <p className="text-zinc-500">
                {HOME_COPY.reviewedSoFar(totalRanked)}
              </p>
            )}
            {action?.kind === HeroAction.Continue && (
              <FlowButton
                kind={FlowButtonKind.Primary}
                nativeButton={false}
                render={<Link to={KORA_REVIEW_PATH} />}
                iconRight={ArrowRight}
              >
                {action.label}
              </FlowButton>
            )}
            {action?.kind === HeroAction.Start && (
              <FlowButton
                kind={FlowButtonKind.Primary}
                loading={starting}
                onClick={start}
                iconRight={ArrowRight}
              >
                {action.label}
              </FlowButton>
            )}
            {hero.stoppable && (
              <div>
                <StopReview assignmentId={hero.stoppable} />
              </div>
            )}
            {startFailed && (
              <p role="alert" className="text-red-700">
                {HOME_COPY.startFailed}
              </p>
            )}
          </div>
        }
        bottomCardStyle={CardStyle.WhiteBorder}
        bottomCardClassName="p-4 sm:p-6"
      />
    </section>
  );
}

export function KoraHomeView({
  home,
  action,
  start,
  starting,
  startFailed,
}: {
  home: KoraHomeDto;
  action: ActionDto | null;
  start: () => void;
  starting: boolean;
  startFailed: boolean;
}) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col lg:max-w-3xl">
      {action ? (
        <ActionHeader action={action} showImage={false}>
          <p className="text-base md:text-lg">{action.shortDescription}</p>
        </ActionHeader>
      ) : (
        <h1 className="text-title mb-6">{HOME_COPY.title}</h1>
      )}
      <div className="flex flex-col gap-y-8 sm:gap-y-12">
        <TaskSection
          hero={heroOf(home)}
          totalRanked={home.totalRanked}
          start={start}
          starting={starting}
          startFailed={startFailed}
        />
        {showBatchTable(home) && (
          <KoraUserBatches
            batches={home.userBatches}
            start={start}
            starting={starting}
          />
        )}
        {action && <ActionAbout action={action} />}
      </div>
    </div>
  );
}

export function KoraHomeBase() {
  const home = useKoraHome();
  const action = useCurrentKoraAction();
  const { more } = useKoraReview(false);
  const navigate = useNavigate();
  const start = () =>
    more.mutate(undefined, {
      onSuccess: () => void navigate(KORA_REVIEW_PATH),
    });

  if (home.isPending || action.isPending) {
    return <div aria-busy className="min-h-64" />;
  }
  if (home.isError || action.isError) {
    return (
      <p role="alert" className="text-red-700">
        {HOME_COPY.loadFailed}
      </p>
    );
  }
  return (
    <KoraHomeView
      home={home.data}
      action={action.data}
      start={start}
      starting={more.isPending}
      startFailed={more.isError}
    />
  );
}

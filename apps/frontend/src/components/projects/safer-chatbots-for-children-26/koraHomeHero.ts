import { KoraUserBatchStatus } from "@alliance/common/kora";
import type { KoraHomeDto, KoraUserBatchDto } from "@alliance/shared/client";
import { taskFlow } from "@alliance/shared/lib/copy";
import { z } from "zod";
import { HOME_COPY } from "./copy";

export enum HeroAction {
  /** Opens the review page on the open user-batch. */
  Continue = "continue",
  /** Creates the offered user-batch, then opens the review page. */
  Start = "start",
}

export type Hero = {
  /** Stands in for the task's instructions once the participant has finished or caught up. */
  status: string | null;
  closesAt: string | null;
  action: { kind: HeroAction; label: string } | null;
  note: string | null;
  /** The open assignment the participant can stop, one without a budget that has reviews. */
  stoppable: string | null;
};

export const statusOf = (batch: KoraUserBatchDto) =>
  z.enum(KoraUserBatchStatus).parse(batch.status);

export const formatShortDate = (iso: string) =>
  new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(
    new Date(iso),
  );

export function heroOf(home: KoraHomeDto): Hero {
  const find = (status: KoraUserBatchStatus) =>
    home.userBatches.find((b) => statusOf(b) === status);
  const open = find(KoraUserBatchStatus.Open);
  if (open) {
    const started = open.progress > 0;
    return {
      status: null,
      closesAt: open.closesAt,
      action: {
        kind: HeroAction.Continue,
        label: started ? taskFlow.continue : taskFlow.begin,
      },
      note: started ? HOME_COPY.progress(open.progress) : HOME_COPY.startIntro,
      stoppable: started && open.remainingMinutes === null ? open.id : null,
    };
  }
  const ready = find(KoraUserBatchStatus.Ready);
  const latest = home.userBatches.find(
    (b) => statusOf(b) !== KoraUserBatchStatus.Ready,
  );
  if (ready && latest && statusOf(latest) === KoraUserBatchStatus.Done) {
    return {
      status: HOME_COPY.reviewedThanks(latest.progress),
      closesAt: ready.closesAt,
      action: { kind: HeroAction.Start, label: HOME_COPY.reviewAnother },
      note: null,
      stoppable: null,
    };
  }
  if (ready) {
    return {
      status: null,
      closesAt: ready.closesAt,
      action: { kind: HeroAction.Start, label: taskFlow.begin },
      note: HOME_COPY.startIntro,
      stoppable: null,
    };
  }
  return {
    status: HOME_COPY.caughtUp,
    closesAt: null,
    action: null,
    note: HOME_COPY.caughtUpNote,
    stoppable: null,
  };
}

/** The table repeats nothing the hero already says. */
export function showBatchTable(home: KoraHomeDto): boolean {
  const [only, ...rest] = home.userBatches;
  if (!only) return false;
  if (rest.length > 0) return true;
  const status = statusOf(only);
  return (
    status !== KoraUserBatchStatus.Open && status !== KoraUserBatchStatus.Ready
  );
}

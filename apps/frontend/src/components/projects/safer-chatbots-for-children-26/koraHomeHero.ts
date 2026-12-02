import { KoraUserBatchStatus } from "@alliance/common/kora";
import type { KoraHomeDto, KoraUserBatchDto } from "@alliance/shared/client";
import { differenceInCalendarDays } from "date-fns";
import { z } from "zod";
import { HOME_COPY } from "./copy";

export enum HeroAction {
  /** Opens the review page on the open user-batch. */
  Continue = "continue",
  /** Creates the offered user-batch, then opens the review page. */
  Start = "start",
}

export type Hero = {
  heading: string;
  action: { kind: HeroAction; label: string } | null;
  note: string | null;
  /** The open assignment the participant can stop, one without a budget that has reviews. */
  stoppable: string | null;
};

const CLOSES_SOON_DAYS = 2;

export const statusOf = (batch: KoraUserBatchDto) =>
  z.enum(KoraUserBatchStatus).parse(batch.status);

export const formatLongDate = (iso: string) =>
  new Intl.DateTimeFormat("en", { month: "long", day: "numeric" }).format(
    new Date(iso),
  );

export const formatShortDate = (iso: string) =>
  new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(
    new Date(iso),
  );

function deadline(closesAt: string | null, now: Date): string {
  if (!closesAt) return "";
  const days = differenceInCalendarDays(new Date(closesAt), now);
  const soon =
    days >= 0 && days <= CLOSES_SOON_DAYS
      ? HOME_COPY.closesSoon(
          new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(
            days,
            "day",
          ),
        )
      : "";
  return HOME_COPY.by(formatLongDate(closesAt)) + soon;
}

export function heroOf(home: KoraHomeDto, now: Date): Hero {
  const find = (status: KoraUserBatchStatus) =>
    home.userBatches.find((b) => statusOf(b) === status);
  const open = find(KoraUserBatchStatus.Open);
  if (open) {
    const started = open.progress > 0;
    return {
      heading: HOME_COPY.review + deadline(open.closesAt, now),
      action: {
        kind: HeroAction.Continue,
        label: started ? HOME_COPY.continueReviewing : HOME_COPY.startReviewing,
      },
      note: started
        ? HOME_COPY.progress(open.progress, open.remainingMinutes)
        : HOME_COPY.startIntro,
      stoppable: started && open.remainingMinutes === null ? open.id : null,
    };
  }
  const ready = find(KoraUserBatchStatus.Ready);
  const latest = home.userBatches.find(
    (b) => statusOf(b) !== KoraUserBatchStatus.Ready,
  );
  if (ready && latest && statusOf(latest) === KoraUserBatchStatus.Done) {
    return {
      heading: HOME_COPY.reviewedThanks(latest.progress),
      action: { kind: HeroAction.Start, label: HOME_COPY.reviewAnother },
      note: null,
      stoppable: null,
    };
  }
  if (ready) {
    return {
      heading: HOME_COPY.review + deadline(ready.closesAt, now),
      action: { kind: HeroAction.Start, label: HOME_COPY.startReviewing },
      note: HOME_COPY.startIntro,
      stoppable: null,
    };
  }
  return {
    heading: HOME_COPY.caughtUp,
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

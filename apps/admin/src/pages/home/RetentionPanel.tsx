import { useMemo, useState } from "react";
import { formatDate } from "../../lib/formatDate";
import { countOf, formatCount } from "../../lib/formatNumber";
import { useAppliedQuery } from "../../lib/useAppliedQuery";
import {
  sameContractRetentionQuery,
  useContractRetentionAdmin,
} from "../../lib/useContractRetentionAdmin";
import Button, { ButtonVariant } from "../../ui/Button";
import { SERIES } from "../../ui/charts/chartColor";
import { NumericAxisChart } from "../../ui/charts/NumericAxisChart";
import { InfoTip } from "../../ui/InfoTip";
import { Skeleton } from "../../ui/Skeleton";
import {
  DateRangeFields,
  Panel,
  PanelControls,
  PanelNote,
  PanelStack,
  type DateRange,
} from "../../ui/templates/Overview";
import { ContentState, LOAD_FAILED_FALLBACK } from "../../ui/templates/States";
import { invalidRangeMessage } from "./homeRules";

const HEIGHT = 320;
const number = (value: unknown) => (typeof value === "number" ? value : 0);
const percent = (rate: number) => `${(rate * 100).toFixed(1)}%`;

type Cohort = NonNullable<ReturnType<typeof useContractRetentionAdmin>["data"]>;

const calendarDate = (isoDate: string) =>
  formatDate(`${isoDate}T00:00:00Z`, { timeZone: "UTC" });

const rangeLabel = (cohort: Cohort) =>
  cohort.startDate === cohort.endDate
    ? calendarDate(cohort.startDate)
    : `${calendarDate(cohort.startDate)} – ${calendarDate(cohort.endDate)}`;

function RetentionCurve({
  cohort,
  updating,
}: {
  cohort: Cohort;
  updating: boolean;
}) {
  const lastDay = cohort.points[cohort.points.length - 1]?.day ?? 0;
  const series = useMemo(
    () => [
      {
        key: "retained",
        label: "Retained",
        color: SERIES[0],
        data: cohort.points.map((point) => ({
          day: point.day,
          rate: point.rate,
          retainedCount: point.retainedCount,
        })),
      },
    ],
    [cohort.points],
  );

  return (
    <>
      <NumericAxisChart
        title="Unbounded retention"
        height={HEIGHT}
        updating={updating}
        multiLineData={series}
        getXValue={(point) => number(point.day)}
        getYValue={(point) => number(point.rate)}
        xAxisFormat={(value) => `${Math.round(value)}`}
        xRange={{ min: 0, max: Math.max(lastDay, 1) }}
        yDomain={[0, 1]}
        yAxisFormat={(value) => `${Math.round(value * 100)}%`}
        showDataPoints={cohort.points.length < 2}
        getHoverContent={(point) => ({
          title: `Day ${number(point.day)}`,
          items: [
            { label: "Retained", value: percent(number(point.rate)) },
            {
              label: "Members",
              value: `${formatCount(number(point.retainedCount))} of ${formatCount(cohort.cohortSize)}`,
            },
          ],
        })}
      />
      <PanelNote>{`Shown through day ${lastDay}.`}</PanelNote>
    </>
  );
}

export function RetentionPanel({ className }: { className?: string }) {
  const [range, setRange] = useState<DateRange>({ start: "", end: "" });
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [asked, setAsked] = useState(false);
  const cohort = useAppliedQuery({
    useQueryFor: useContractRetentionAdmin,
    loadErrorFallback: LOAD_FAILED_FALLBACK,
    same: sameContractRetentionQuery,
  });

  const view = () => {
    const invalid = invalidRangeMessage(range);
    setRangeError(invalid);
    if (invalid) return;
    setAsked(true);
    cohort.apply({ startDate: range.start, endDate: range.end });
  };

  const data = cohort.data;
  const noFinishedDay = data != null && data.points.length === 0;

  return (
    <Panel
      title="Retention"
      description={
        data
          ? data.cohortSize === 0
            ? rangeLabel(data)
            : `${countOf(data.cohortSize, "member")} · ${rangeLabel(data)}`
          : undefined
      }
      action={
        <InfoTip label="About retention">
          <span className="block">
            This is everyone whose first contract was signed between the two
            dates, including both. Dates are Pacific. Signing again later
            doesn't move someone to a different set of dates.
          </span>
          <span className="mt-2 block">
            Days are counted in 24-hour stretches from the moment of that first
            sign. Day 0 is the sign itself. Day 30 is 30 of those stretches
            later.
          </span>
          <span className="mt-2 block">
            A person counts on a day when their contract was active then, or
            active again any day after. If they suspend and later sign again,
            the days in between still count, because they came back. If a sign
            and a suspension happen at the same moment, the one recorded last is
            the one that counts.
          </span>
          <span className="mt-2 block">
            Days that not everyone has reached yet are left off, so a recent
            sign doesn't change the earlier part of the line. The percentage is
            the people who counted that day, out of everyone in the group.
          </span>
        </InfoTip>
      }
      className={className}
    >
      <PanelStack>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            view();
          }}
        >
          <PanelControls
            actions={
              <Button
                type="submit"
                variant={ButtonVariant.Default}
                size="small"
                busy={cohort.loading}
              >
                View cohort
              </Button>
            }
          >
            <DateRangeFields
              range={range}
              onChange={(next) => {
                setRange(next);
                setRangeError(null);
              }}
              startLabel="Signed from"
              endLabel="Signed to"
              help="Pacific dates, including both."
              error={rangeError}
            />
          </PanelControls>
        </form>
        {!asked ? (
          <PanelNote>Select View cohort to load this range.</PanelNote>
        ) : (
          <ContentState
            loading={cohort.loading && !data}
            skeleton={<Skeleton className="h-80 w-full" />}
            error={cohort.loadError}
            errorTitle="Couldn't load retention"
            onRetry={view}
            empty={noFinishedDay}
            emptyTitle={
              data?.cohortSize === 0
                ? "No members signed in this range"
                : "No finished day for this range yet"
            }
            emptyDescription={
              data && data.cohortSize > 0
                ? `${countOf(data.cohortSize, "member")} signed in this range.`
                : undefined
            }
          >
            {data && data.points.length > 0 && (
              <RetentionCurve cohort={data} updating={cohort.loading} />
            )}
          </ContentState>
        )}
      </PanelStack>
    </Panel>
  );
}

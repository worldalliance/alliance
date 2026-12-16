## Unbounded retention

Checked 15 December 2026.

- Mixpanel's retention report, [Retention](https://docs.mixpanel.com/docs/reports/retention). Vendor documentation of Mixpanel's own report (V). "On or After" retention is the percentage of users who come back on a time unit or any time unit afterward, and it is the report's default. The same page says the retention curve is a line chart and a table of the same data, and that a box with an asterisk is still in progress. It also says intervalized averages count only completed periods, so newer users who have not had time to qualify do not lower the later buckets.
- Mixpanel's query API, [Query Retention Report](https://docs.mixpanel.com/reference/retention-query). Vendor documentation (V). `unbounded_retention` defaults to false there, and when true "day N is equal to users who retained on day N and any day after."
- PostHog's retention insight, [Retention](https://posthog.com/docs/product-analytics/retention). Vendor documentation (V). "On or after" is "also known as cumulative, rolling or unbounded retention": the number for a day includes users who returned on that day or any later day. The insight is a graph and a cohort table. A person is in one cohort. Periods still in progress are marked, and they update as more data arrives.

## Day boundaries

Checked 15 December 2026, on the same Mixpanel retention page. Vendor documentation (V). The default window is rolling from each user's start event: day 1 is 24–48 hours after it. Calendar days, where day 1 is the next calendar day even when that is only a few hours later, are the advanced mode.

## How churn is measured

Checked 15 December 2026, in this repository.

- `ContractAnalyticsService.getContractStatusHistory` counts a member who has signed by the end of a day as churned when `isContractActiveAt` is false at that instant, and active when it is true.
- `getTimeToChurnSamples` skips anyone `isContractActiveAt` still counts as active now. For the rest, the sample's length is the time from their latest `signed` event to their latest task completion, or 0 when they have no completion. The completion time places the bar. It does not decide who has churned.
- `PlatformTenureAnalyticsService.getPlatformTenureCohortStats` puts a member in the "joined N weeks ago" cohort by their earliest `signed` event, and counts them active or churned with `hasActiveContract`.

import { type ActionAvailability } from "@alliance/shared/client";
import type { ParsedActionDto } from "@alliance/shared/parsed-dtos";
import { href, Link } from "react-router";
import { adminRefusalMessage } from "../../../lib/adminRefusal";
import { formatDateTime } from "../../../lib/formatDate";
import { LAUNCH_TIME_ZONE } from "../../../lib/launchTimeZone";
import { useConfirmOnPage } from "../../../lib/useConfirmOnPage";
import Button, { ButtonVariant } from "../../../ui/Button";
import { linkClass } from "../../../ui/styles";
import { FormSection } from "../../../ui/templates/Form";
import { LAUNCH_CONFIRM_TEXT } from "../events/eventRules";
import { eventsAfterLaunch } from "./availabilityRules";
import { useTaskAvailability } from "./useTaskAvailability";

const ALWAYS_ON: ActionAvailability = "always_on";
const WEEKLY: ActionAvailability = "weekly";

/**
 * Weekly or always-on, and relaunching an always-on task. Each control writes
 * at once, apart from the Details form's save.
 */
export function AvailabilitySection({
  task,
  setError,
}: {
  task: ParsedActionDto;
  setError: (message: string | null) => void;
}) {
  const confirm = useConfirmOnPage();
  const { setAvailability, relaunch } = useTaskAvailability(task.id);
  const alwaysOn = task.availability === ALWAYS_ON;
  const later = eventsAfterLaunch(task.events);

  const makeAlwaysOn = async () => {
    const removed =
      later.length === 0
        ? "It has no deadline or later events to remove."
        : `This removes its deadline and the ${later.length === 1 ? "event" : `${later.length} events`} after its launch (${later.map((event) => event.title).join(", ")}). Making it weekly again doesn't bring them back.`;
    const confirmed = await confirm({
      title: `Make “${task.name}” always-on?`,
      message: [
        removed,
        task.suite ? `It leaves the suite “${task.suite.name}”.` : null,
        "It stays open with no deadline. Every member in its cohort with a running agreement gets it as optional work, including members who join later. No one is notified.",
      ]
        .filter((line) => line !== null)
        .join("\n"),
      confirmLabel: "Make always-on",
      destructive: later.length > 0,
      requiredText: LAUNCH_CONFIRM_TEXT,
    });
    if (!confirmed) return;
    setError(null);
    setAvailability.mutate(ALWAYS_ON, {
      onError: (error) =>
        setError(
          adminRefusalMessage(error, "Couldn't make the task always-on."),
        ),
    });
  };

  const makeWeekly = async () => {
    const confirmed = await confirm({
      title: `Make “${task.name}” weekly?`,
      message:
        "It stays open with no deadline until you add one in its events, and it goes back to counting toward missed weeks once it has a deadline and a suite.",
      confirmLabel: "Make weekly",
    });
    if (!confirmed) return;
    setError(null);
    setAvailability.mutate(WEEKLY, {
      onError: (error) =>
        setError(adminRefusalMessage(error, "Couldn't make the task weekly.")),
    });
  };

  const relaunchTask = async () => {
    const confirmed = await confirm({
      title: `Relaunch “${task.name}”?`,
      message:
        "It goes back into the queue of every member who completed it, withdrew or hid it before now. No one is notified.",
      confirmLabel: "Relaunch",
      requiredText: LAUNCH_CONFIRM_TEXT,
    });
    if (!confirmed) return;
    setError(null);
    relaunch.mutate(undefined, {
      onError: (error) =>
        setError(adminRefusalMessage(error, "Couldn't relaunch the task.")),
    });
  };

  return (
    <FormSection
      title="Availability"
      description={
        alwaysOn
          ? "Always-on: open with no deadline, optional for members, and never part of a missed week."
          : "Weekly: runs between its launch and deadline, in its suite's week."
      }
      actions={
        <div className="flex gap-2">
          {alwaysOn && (
            <Button
              variant={ButtonVariant.Default}
              busy={relaunch.isPending}
              onClick={() => void relaunchTask()}
            >
              Relaunch
            </Button>
          )}
          <Button
            variant={ButtonVariant.Default}
            busy={setAvailability.isPending}
            onClick={() => void (alwaysOn ? makeWeekly() : makeAlwaysOn())}
          >
            {alwaysOn ? "Make weekly" : "Make always-on"}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-2 text-body">
        {alwaysOn && (
          <p className="text-fg-muted">
            {task.relaunchedAt.length === 0
              ? "Not relaunched yet."
              : `Relaunched ${task.relaunchedAt
                  .map((date) =>
                    formatDateTime(date, { timeZone: LAUNCH_TIME_ZONE }),
                  )
                  .join("; ")}.`}
          </p>
        )}
        <p className="text-fg-muted">
          New members do two always-on tasks first.{" "}
          <Link className={linkClass} to={href("/tasks/first-tasks")}>
            Pick new members' first tasks
          </Link>
        </p>
      </div>
    </FormSection>
  );
}

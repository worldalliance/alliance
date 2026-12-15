import { type FormSchema } from "@alliance/common/forms/form-schema";
import {
  type FormResponseOutputDto,
  type UserDto,
} from "@alliance/shared/client";
import { completionSubtitle } from "@alliance/shared/lib/completionSubtitle";
import { taskFlow } from "@alliance/shared/lib/copy";
import { useNextTaskDevSwitch } from "@alliance/shared/lib/nextTaskDevSwitch";
import { NoNextTask, type OfferedTask } from "@alliance/shared/lib/useNextTask";
import { cn } from "@alliance/shared/styles/util";
import { useMediaQuery } from "@alliance/sharedweb/lib/useMediaQuery";
import { ModalTitle } from "@alliance/sharedweb/ui/Modal";
import { ArrowRight, ListTodo, Share, UserPlus, X } from "lucide-react";
import { useRef } from "react";
import ProgressBar from "../system/ProgressBar";
import FlowButton, { FlowButtonKind } from "./FlowButton";
import { flowMotion, REDUCED_MOTION, transition } from "./flowMotion";
import { localFlowStorage } from "./localFlowStorage";
import NextTaskCard from "./NextTaskCard";
import NextTaskDevSwitch from "./NextTaskDevSwitch";
import TaskAnswersCard from "./TaskAnswersCard";
import TaskFlowHeader from "./TaskFlowHeader";
import { FLOW_COLUMN, FLOW_SCROLL } from "./TaskFlowScreen";
import TasksHomePreview from "./TasksHomePreview";

const KEEPS_OPEN = { "data-keeps-open": true };
// `button` so the screen's own buttons don't also close it as a background tap.
const KEEPS_OPEN_SELECTOR = "button, [data-keeps-open]";
const keepsOpen = (target: EventTarget | null) =>
  target instanceof Element && target.closest(KEEPS_OPEN_SELECTOR) !== null;

// Tailwind's `md`, where the side nav shows beside the flow.
export const WIDE_QUERY = "(min-width: 48rem)";

export default function TaskFlowComplete({
  schema,
  submission,
  user,
  fading,
  leavesToTasks,
  next: offered,
  actionId,
  onClose,
  onGoHome,
  onOpenTaskPage,
  onInvite,
  onSignUp,
}: {
  schema: FormSchema;
  submission: FormResponseOutputDto | null;
  user: UserDto | undefined;
  fading: boolean;
  /** Whether closing takes the member to the tasks homepage; a guest is sent elsewhere. */
  leavesToTasks: boolean;
  next: OfferedTask | NoNextTask;
  /** The task this screen completes. */
  actionId: number;
  onClose: () => void;
  /** Takes the member to their tasks page from the card shown when none are left. */
  onGoHome: () => void;
  onOpenTaskPage: () => void;
  /** Null for a guest, who has no one to invite. */
  onInvite: (() => void) | null;
  /** Offered to a guest in place of the invite. */
  onSignUp: (() => void) | null;
}) {
  const pressStartedInside = useRef(false);
  const surface = useRef<HTMLDivElement>(null);
  const wide = useMediaQuery(WIDE_QUERY);
  const { noNext } = useNextTaskDevSwitch(localFlowStorage);
  const next = import.meta.env.DEV && noNext ? NoNextTask.NoneLeft : offered;
  // With no task left, the card carries this screen away over the tasks page.
  const sweeps = next === NoNextTask.NoneLeft && leavesToTasks;
  const invite = onInvite
    ? { onClick: onInvite, label: taskFlow.inviteFriend }
    : onSignUp && { onClick: onSignUp, label: taskFlow.joinAlliance };
  const closeButton = (kind: FlowButtonKind) => (
    <FlowButton
      kind={kind}
      onClick={onClose}
      iconLeft={leavesToTasks ? ListTodo : X}
    >
      {leavesToTasks ? taskFlow.viewTasks : taskFlow.closeTask}
    </FlowButton>
  );
  const inviteButton = (kind: FlowButtonKind) =>
    invite ? (
      <FlowButton kind={kind} onClick={invite.onClick} iconLeft={UserPlus}>
        {invite.label}
      </FlowButton>
    ) : null;

  const card = (shown: OfferedTask | null) => (
    <NextTaskCard
      next={shown}
      swipes={!wide}
      surface={surface}
      onOpen={shown ? shown.onOpen : onGoHome}
    />
  );
  const buttons = (
    <div className={cn(FLOW_COLUMN, "flex flex-col gap-y-3 py-4")}>
      {closeButton(FlowButtonKind.Secondary)}
      {inviteButton(FlowButtonKind.Primary)}
    </div>
  );
  const footer = () => {
    if (typeof next === "object") return card(next);
    switch (next) {
      case NoNextTask.NoneLeft:
        return leavesToTasks ? card(null) : buttons;
      case NoNextTask.Pending:
        return null;
      case NoNextTask.NotOffered:
        return buttons;
      default:
        throw new Error(`unknown next task state: ${next satisfies never}`);
    }
  };

  const screen = (
    <div
      ref={surface}
      className={cn(
        "relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white",
        sweeps && "shadow-[0_8px_24px_rgba(0,0,0,0.12)]",
        fading && "opacity-0",
        REDUCED_MOTION,
      )}
      style={{ transition: transition(flowMotion.recolor, "opacity") }}
      onPointerDown={(event) => {
        pressStartedInside.current = keepsOpen(event.target);
      }}
      onClick={(event) => {
        // A drag that starts on the card and ends on the background is a text
        // selection, not a dismissal.
        if (pressStartedInside.current || keepsOpen(event.target)) return;
        onClose();
      }}
    >
      <div className={cn(FLOW_COLUMN, "pt-8")}>
        <ProgressBar progress={100} total={100} label={taskFlow.progress} />
      </div>
      <div className="relative">
        <TaskFlowHeader
          onClose={onClose}
          disabled={false}
          progressSaved={false}
          onWithdraw={null}
          actions={
            <>
              {onInvite ? (
                <FlowButton
                  kind={FlowButtonKind.Icon}
                  onClick={onInvite}
                  aria-label={taskFlow.inviteFriend}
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
          }
        />
        {import.meta.env.DEV ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <NextTaskDevSwitch />
          </div>
        ) : null}
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div className={cn("min-h-0 flex-1", FLOW_SCROLL)}>
          <div className={cn(FLOW_COLUMN, "pt-4 pb-12")}>
            <ModalTitle
              className="text-4xl font-semibold text-green"
              {...KEEPS_OPEN}
            >
              {taskFlow.complete}
            </ModalTitle>
            <p className="mt-3 text-base text-zinc-900" {...KEEPS_OPEN}>
              {completionSubtitle(schema)}
            </p>
            <TaskAnswersCard
              className="mt-6 border border-zinc-200"
              submission={submission}
              user={user}
              {...KEEPS_OPEN}
            />
          </div>
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-white to-transparent"
        />
      </div>
      {footer()}
    </div>
  );
  if (!sweeps) return screen;
  return (
    <div className="relative flex min-h-0 flex-1 flex-col" data-reveals-below>
      <div className="absolute inset-0">
        <TasksHomePreview completedActionId={actionId} />
      </div>
      {screen}
    </div>
  );
}

import { taskFlow } from "@alliance/shared/lib/copy";
import { ArrowRight, Share, type LucideIcon } from "lucide-react";
import { type MouseEvent } from "react";
import { Link } from "react-router";
import FlowButton, { FlowButtonKind, flowLinkClass } from "./FlowButton";

/** Where a button of the header leads: a page, as a link, or whatever `onPress` does. */
export type CompletionExit =
  | {
      to: string;
      /** Follows the link in this tab, in place of the link itself. */
      onFollow?: () => void;
    }
  | { onPress: () => void };

const opensHere = (event: MouseEvent) =>
  event.button === 0 &&
  !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

function ExitButton({
  exit,
  name,
  icon: Icon,
}: {
  exit: CompletionExit;
  name: string;
  icon: LucideIcon;
}) {
  const named = { "aria-label": name, title: name };
  const icon = <Icon size={20} aria-hidden />;
  if (!("to" in exit)) {
    return (
      <FlowButton kind={FlowButtonKind.Icon} onClick={exit.onPress} {...named}>
        {icon}
      </FlowButton>
    );
  }
  const { to, onFollow } = exit;
  return (
    <Link
      to={to}
      className={flowLinkClass(FlowButtonKind.Icon)}
      onClick={(event) => {
        if (!onFollow || !opensHere(event)) return;
        event.preventDefault();
        onFollow();
      }}
      {...named}
    >
      {icon}
    </Link>
  );
}

/** The buttons at the right of a completion screen's header. */
export default function CompletionActions({
  invite,
  taskPage,
}: {
  /** Null for a guest, who has no one to invite. */
  invite: CompletionExit | null;
  taskPage: CompletionExit;
}) {
  return (
    <>
      {invite ? (
        <ExitButton exit={invite} name={taskFlow.inviteFriend} icon={Share} />
      ) : null}
      <ExitButton
        exit={taskPage}
        name={taskFlow.taskDetails}
        icon={ArrowRight}
      />
    </>
  );
}

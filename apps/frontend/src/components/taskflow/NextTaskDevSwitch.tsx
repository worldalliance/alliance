import { useNextTaskDevSwitch } from "@alliance/shared/lib/nextTaskDevSwitch";
import { cn } from "@alliance/shared/styles/util";
import { localFlowStorage } from "./localFlowStorage";

function Choice({
  label,
  on,
  onClick,
}: {
  label: string;
  on: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={cn(
        "h-7 min-w-7 cursor-pointer rounded-full px-2",
        on && "bg-white text-zinc-900",
      )}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

/** DEV-SWITCH(next-task): shows the screen with no next task, or replays the swipe hint. */
export default function NextTaskDevSwitch() {
  const devSwitch = useNextTaskDevSwitch(localFlowStorage);
  return (
    <div
      className="pointer-events-auto flex gap-1 rounded-full bg-zinc-900/80 p-1 text-xs text-white"
      data-keeps-open
    >
      <Choice
        label="None"
        on={devSwitch.noNext}
        onClick={() => devSwitch.setNoNext(!devSwitch.noNext)}
      />
      <Choice label="Hint" on={false} onClick={devSwitch.replayHint} />
    </div>
  );
}

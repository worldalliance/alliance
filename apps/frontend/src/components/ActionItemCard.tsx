import { isActionShareable } from "@alliance/common/actionShare";
import {
  ActionItemCardPropsShared,
  showCompletedBar,
} from "@alliance/shared/lib/actionItemCard";
import { hasViewerCompletedAction } from "@alliance/shared/lib/actionUtils";
import { clipboardCopy } from "@alliance/shared/lib/copy";
import { cn } from "@alliance/shared/styles/util";
import CheckIcon from "@alliance/sharedweb/ui/icons/CheckIcon";
import { zIndex } from "@alliance/sharedweb/ui/zIndex";
import { Link2Icon } from "lucide-react";
import React, { useCallback } from "react";
import { Link, href } from "react-router";
import { useCopyActionShareText } from "../lib/actionShare";
import ActionCompletedBarWithInfo from "../pages/app/ActionCompletedBarWithInfo";
import ShareButton from "./ShareButton";

export interface ActionItemCardProps extends ActionItemCardPropsShared {
  className?: string;
}

const ActionItemCard: React.FC<ActionItemCardProps> = ({
  action,
  className,
  friendCommitmentActivities,
}) => {
  const shouldShowCompletedBar = showCompletedBar(action);

  const copyActionShareText = useCopyActionShareText();
  const handleShareAction = useCallback(
    () => copyActionShareText({ actionId: action.id, isAuthenticated: true }),
    [copyActionShareText, action.id],
  );

  return (
    <div
      className={cn(
        "group/card relative p-3 md:p-4 border-1 border-zinc-200 rounded-[7px] hover:bg-white/50",
        className,
      )}
    >
      <div className="flex flex-row gap-x-3 md:gap-x-4">
        <div className="flex flex-col justify-between flex-1">
          <div className="flex flex-row items-start gap-x-8">
            <div className="flex-1 flex flex-col">
              <div className="flex flex-row items-center justify-between gap-x-2">
                <Link
                  to={href("/actions/:id", { id: action.id.toString() })}
                  className="font-medium text-black after:absolute after:inset-0"
                >
                  {action.name}
                </Link>
                <div className="flex flex-row items-center gap-x-2">
                  {isActionShareable(action) && (
                    <ShareButton
                      onClick={handleShareAction}
                      icon={Link2Icon}
                      label={clipboardCopy.copyLink}
                      copiedLabel={clipboardCopy.copiedToClipboard}
                      className={cn(
                        "relative text-zinc-500 hover:text-zinc-700",
                        zIndex.raised,
                      )}
                      iconClassName="h-4 w-4 shrink-0"
                      iconOnly
                    />
                  )}
                  {hasViewerCompletedAction(action) && <CheckIcon size={20} />}
                </div>
              </div>
              <p className="text-zinc-500">{action.shortDescription}</p>
            </div>
          </div>
        </div>
      </div>
      {shouldShowCompletedBar && (
        <ActionCompletedBarWithInfo
          action={action}
          friendActivities={friendCommitmentActivities ?? null}
          className="mt-4"
          barRounded="rounded-[3px]"
          barClassName="inset-shadow-sm"
          barFillClassName="shadow-[0_0_4px] shadow-green/50 transition-shadow group-hover/card:shadow-[0_0_7px] group-hover/card:shadow-green/40"
          dark
        />
      )}
    </div>
  );
};

export default ActionItemCard;

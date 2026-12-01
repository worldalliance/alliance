import { type UserDto } from "@alliance/shared/client";
import { formatTime } from "@alliance/shared/lib/utils";
import { cn } from "@alliance/shared/styles/util";
import {
  useOutputItems,
  type OutputSource,
} from "@alliance/shared/useOutputItems";
import { OutputRenderer } from "@alliance/sharedweb/forms/OutputRenderer";
import { AvatarProfile } from "@alliance/sharedweb/ui/Avatar";
import { type ComponentProps } from "react";

/** The member's own answers through the form's output view; nothing when it shows nothing. */
export default function TaskAnswersCard({
  output,
  user,
  plain = false,
  completedAt,
  className,
  ...props
}: ComponentProps<"div"> & {
  output: Omit<OutputSource, "ownView">;
  user: UserDto | undefined;
  /** The completion screen's look: a larger photo and answers as bare text. */
  plain?: boolean;
  completedAt?: string;
}) {
  const source = { ...output, ownView: true };
  const outputItems = useOutputItems(source);
  if (outputItems.length === 0) return null;

  return (
    <div
      className={cn("flex flex-col gap-y-4 rounded-md bg-white p-6", className)}
      {...props}
    >
      {user ? (
        <div className="flex items-center gap-x-3">
          <AvatarProfile
            pfp={user.profilePicture}
            alt={user.name}
            size={plain ? "override" : "medium"}
            className={plain ? "size-12 rounded-md" : undefined}
          />
          <div className="flex-1">
            <p className="text-base font-semibold text-zinc-900">{user.name}</p>
            {completedAt ? (
              <p className="text-[11pt] text-zinc-500">
                {formatTime(new Date(completedAt), { addSuffix: true })}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
      <OutputRenderer {...source} plain={plain} />
    </div>
  );
}

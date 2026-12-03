import { publicToggle } from "@alliance/shared/forms/outputPublicToggle";
import { useKoraActionOutput } from "@alliance/shared/lib/useKoraActionOutput";
import { PublicToggleCheckbox } from "@alliance/sharedweb/forms/OutputPublicToggle";
import { useAuth } from "../lib/AuthContext";
import TaskAnswersCard from "./taskflow/TaskAnswersCard";

/** The member's Kora review output, with the choice to keep it from other members when `shareToggle` is set. */
export default function KoraActionOutput({
  actionId,
  shareToggle = false,
  className,
}: {
  actionId: number;
  shareToggle?: boolean;
  className?: string;
}) {
  const { user } = useAuth();
  const kora = useKoraActionOutput(actionId);
  if (!kora.output) return null;
  return (
    <div className={className}>
      <TaskAnswersCard
        className="border border-zinc-200"
        output={{ submission: kora.output }}
        user={user}
        plain
      />
      {shareToggle && (
        <>
          <PublicToggleCheckbox
            toggle={publicToggle({
              privateByDefault: false,
              sharePublicly: kora.sharePublicly,
            })}
            disabled={false}
            onChange={kora.setSharePublicly}
          />
          {kora.error && (
            <p role="alert" className="mt-2 text-sm text-red-800">
              {kora.error}
            </p>
          )}
        </>
      )}
    </div>
  );
}

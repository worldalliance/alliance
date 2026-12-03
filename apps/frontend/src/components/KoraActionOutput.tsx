import { useKoraActionOutput } from "@alliance/shared/lib/useKoraActionOutput";
import { useAuth } from "../lib/AuthContext";
import TaskAnswersCard from "./taskflow/TaskAnswersCard";

/** The member's Kora review output on their completion screen. Whether others see it follows their privacy setting. */
export default function KoraActionOutput({
  actionId,
  className,
}: {
  actionId: number;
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
    </div>
  );
}

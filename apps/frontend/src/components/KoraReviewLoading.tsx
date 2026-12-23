import { cn } from "@alliance/shared/styles/util";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import TaskFlowHeader from "./taskflow/TaskFlowHeader";
import { FLOW_COLUMN, TaskFlowPage } from "./taskflow/TaskFlowScreen";

/** A Kora review's page while its state loads, the first it shows once the intro is seen. */
export default function KoraReviewLoading({
  onClose,
}: {
  onClose: () => void;
}) {
  return (
    <>
      <div className="pt-4">
        <TaskFlowHeader
          onClose={onClose}
          disabled={false}
          progressSaved={false}
          onWithdraw={null}
        />
      </div>
      <TaskFlowPage>
        <div className={cn(FLOW_COLUMN, "flex justify-center py-12")}>
          <Spinner />
        </div>
      </TaskFlowPage>
    </>
  );
}

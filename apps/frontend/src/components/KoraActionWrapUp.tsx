import { formSchema } from "@alliance/common/forms/form-schema";
import { FORMULA_SOURCES_CHANGED } from "@alliance/common/forms/formula-options";
import {
  koraWrapUpHasQuestions,
  koraWrapUpSchema,
} from "@alliance/common/forms/kora-intro";
import type { SubmitFormDto } from "@alliance/shared/client";
import { formulaSourcesChanged } from "@alliance/shared/forms/formulaChoices";
import { formAlreadySubmitted } from "@alliance/shared/lib/actionTaskPanel";
import { KORA_ACTION_COPY } from "@alliance/shared/lib/koraAction";
import { useAction } from "@alliance/shared/lib/useAction";
import { useKoraWrapUpSubmit } from "@alliance/shared/lib/useKoraWrapUpSubmit";
import { useTaskForm } from "@alliance/shared/lib/useTaskForm";
import { FlowVideoAutoplay } from "@alliance/shared/lib/useVideoAutoplay";
import FormRenderer from "@alliance/sharedweb/forms/FormRenderer";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "../lib/AuthContext";
import LoadFailed from "./LoadFailed";
import FlowButton, { FlowButtonKind } from "./taskflow/FlowButton";
import { FLOW_COLUMN } from "./taskflow/TaskFlowScreen";

export const koraWrapUpSeenKey = (params: {
  userId: number;
  actionId: number;
}) => `kora-wrap-up-seen:${params.userId}:${params.actionId}`;

type Frame = (children: ReactNode, footer?: ReactNode) => ReactNode;

/**
 * The action's wrap-up, offered once on this device after the member's review, then `children`.
 * `frame` gives it the review's header and page.
 */
export default function KoraWrapUpGate({
  actionId,
  userId,
  frame,
  children,
}: {
  actionId: number;
  userId: number;
  frame: Frame;
  children: ReactNode;
}) {
  const { user, loading: userLoading } = useAuth();
  const seenKey = koraWrapUpSeenKey({ userId, actionId });
  const [done, setDone] = useState(
    () => localStorage.getItem(seenKey) !== null,
  );
  const action = useAction(actionId);
  const taskFormId = action.data?.taskFormId ?? null;
  const form = useTaskForm(taskFormId, { enabled: !done });
  const schema = useMemo(
    () => (form.data ? formSchema.parse(form.data.schema) : null),
    [form.data],
  );
  const asks = schema !== null && koraWrapUpHasQuestions(schema);
  const [error, setError] = useState<string | null>(null);
  const send = useKoraWrapUpSubmit(actionId);
  useEffect(() => {
    if (asks) localStorage.setItem(seenKey, "true");
  }, [asks, seenKey]);

  if (done || (action.data && taskFormId === null)) return children;
  const failed = action.isError ? action : form.isError ? form : null;
  const skip = (
    <FlowButton kind={FlowButtonKind.Secondary} onClick={() => setDone(true)}>
      {KORA_ACTION_COPY.wrapUpSkip}
    </FlowButton>
  );
  if (failed) {
    return frame(
      <div role="alert">
        <LoadFailed
          message={KORA_ACTION_COPY.wrapUpLoadFailed}
          onRetry={() => void failed.refetch()}
          retrying={failed.isFetching}
        />
      </div>,
      skip,
    );
  }
  if (schema === null || !form.data) {
    return frame(
      <div className="flex justify-center py-12" aria-busy>
        <Spinner />
      </div>,
    );
  }
  if (!asks) return children;

  const submit = async (data: SubmitFormDto): Promise<boolean> => {
    setError(null);
    const result = await send(data).catch(() => null);
    if (result === null) {
      setError(KORA_ACTION_COPY.wrapUpSubmitFailed);
      return false;
    }
    if (result.response.ok || formAlreadySubmitted(result)) {
      setDone(true);
      return true;
    }
    setError(
      formulaSourcesChanged(result)
        ? FORMULA_SOURCES_CHANGED
        : KORA_ACTION_COPY.wrapUpSubmitFailed,
    );
    return false;
  };
  return frame(
    <div className={FLOW_COLUMN}>
      <FlowVideoAutoplay>
        <FormRenderer
          form={koraWrapUpSchema(schema)}
          id={form.data.id}
          formSnapshotId={form.data.formSnapshotId}
          actionId={actionId}
          persistKey={null}
          userId={userId}
          user={user ?? undefined}
          userLoading={userLoading}
          loadCurrentUserLocation
          onSubmit={submit}
          renderFormAsCompleted={false}
        />
      </FlowVideoAutoplay>
      {error && (
        <p role="alert" className="mt-4 text-red-600">
          {error}
        </p>
      )}
    </div>,
    skip,
  );
}

import { FORMULA_SOURCES_CHANGED } from "@alliance/common/forms/formula-options";
import {
  koraWrapUpHasQuestions,
  koraWrapUpSchema,
} from "@alliance/common/forms/kora-intro";
import type { SubmitFormDto } from "@alliance/shared/client";
import { formulaSourcesChanged } from "@alliance/shared/forms/formulaChoices";
import { formAlreadySubmitted } from "@alliance/shared/lib/actionTaskPanel";
import { KORA_ACTION_COPY } from "@alliance/shared/lib/koraAction";
import { KoraFormStatus, useKoraForm } from "@alliance/shared/lib/useKoraForm";
import { useKoraWrapUpSubmit } from "@alliance/shared/lib/useKoraWrapUpSubmit";
import FormRenderer from "@alliance/sharedweb/forms/FormRenderer";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import { useEffect, useState, type ReactNode } from "react";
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
  const koraForm = useKoraForm(actionId, { enabled: !done });
  const schema =
    koraForm.status === KoraFormStatus.Ready ? koraForm.schema : null;
  const asks = schema !== null && koraWrapUpHasQuestions(schema);
  const [error, setError] = useState<string | null>(null);
  const send = useKoraWrapUpSubmit(actionId);
  useEffect(() => {
    if (asks) localStorage.setItem(seenKey, "true");
  }, [asks, seenKey]);

  if (done) return children;
  const skip = (
    <FlowButton kind={FlowButtonKind.Secondary} onClick={() => setDone(true)}>
      {KORA_ACTION_COPY.wrapUpSkip}
    </FlowButton>
  );
  switch (koraForm.status) {
    case KoraFormStatus.Loading:
      return frame(
        <div className="flex justify-center py-12" aria-busy>
          <Spinner />
        </div>,
      );
    case KoraFormStatus.Failed:
      return frame(
        <div role="alert">
          <LoadFailed
            message={KORA_ACTION_COPY.wrapUpLoadFailed}
            onRetry={koraForm.retry}
            retrying={koraForm.retrying}
          />
        </div>,
        skip,
      );
    case KoraFormStatus.NoForm:
      return children;
    case KoraFormStatus.Ready:
      break;
    default:
      throw new Error(`unknown status: ${koraForm satisfies never}`);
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
      <FormRenderer
        form={koraWrapUpSchema(koraForm.schema)}
        id={koraForm.form.id}
        formSnapshotId={koraForm.form.formSnapshotId}
        actionId={actionId}
        persistKey={null}
        userId={userId}
        user={user ?? undefined}
        userLoading={userLoading}
        loadCurrentUserLocation
        onSubmit={submit}
        renderFormAsCompleted={false}
      />
      {error && (
        <p role="alert" className="mt-4 text-red-600">
          {error}
        </p>
      )}
    </div>,
    skip,
  );
}

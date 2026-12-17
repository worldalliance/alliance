import { FormSchema } from "@alliance/common/forms/form-schema";
import { FORMULA_SOURCES_CHANGED } from "@alliance/common/forms/formula-options";
import type {
  FollowUpFormDto,
  SubmitFormDto,
} from "@alliance/shared/client/types.gen";
import { formulaSourcesChanged } from "@alliance/shared/forms/formulaChoices";
import { seedsFromMember } from "@alliance/shared/forms/useFormSchemaMaps";
import { useHoldsDrawnCopy } from "@alliance/shared/lib/drawnCopy";
import { failedToLoad } from "@alliance/shared/lib/failedToLoad";
import {
  followUpDraftStorageKey,
  followUpFormIntro,
  followUpPersistKey,
} from "@alliance/shared/lib/followUpForm";
import { useTaskForm } from "@alliance/shared/lib/useTaskForm";
import { useTaskFormSubmission } from "@alliance/shared/lib/useTaskFormSubmission";
import { CardStyle } from "@alliance/shared/styles/card";
import FormRenderer from "@alliance/sharedweb/forms/FormRenderer";
import AppMarkdownWrapper from "@alliance/sharedweb/ui/AppMarkdownWrapper";
import Card from "@alliance/sharedweb/ui/Card";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import { useToast } from "@alliance/sharedweb/ui/ToastProvider";
import posthog from "posthog-js";
import { useCallback, useMemo, useState } from "react";
import { useAuth } from "../lib/AuthContext";

interface FollowUpFormPanelProps {
  followUpForm: FollowUpFormDto;
  actionId: number;
  border?: boolean;
}

export default function FollowUpFormPanel({
  followUpForm,
  actionId,
  border = false,
}: FollowUpFormPanelProps) {
  const [error, setError] = useState<string | null>(null);
  const [formInstanceKey, setFormInstanceKey] = useState(0);
  const { user, loading: userLoading } = useAuth();
  const { success } = useToast();

  const formQuery = useTaskForm(followUpForm.formId);
  const { data: form, error: formError } = formQuery;
  const loading = formQuery.isPending && !failedToLoad(formQuery);
  const { submitFollowUp } = useTaskFormSubmission();

  const handleSubmit = useCallback(
    async (data: SubmitFormDto): Promise<boolean> => {
      setError(null);
      const submitted = await submitFollowUp({ followUpForm, data });
      if (!submitted.ok) {
        setError(
          formulaSourcesChanged(submitted.error)
            ? FORMULA_SOURCES_CHANGED
            : "Failed to submit. Please try again.",
        );
        return false;
      }
      if (form) {
        window.localStorage.removeItem(
          followUpDraftStorageKey({
            formId: form.id,
            followUpFormId: followUpForm.id,
          }),
        );
      }
      success("Response submitted!");
      setFormInstanceKey((k) => k + 1);
      return true;
    },
    [followUpForm, form, submitFollowUp, success],
  );

  const { distinctId, sessionReplayUrl } = useMemo(
    () => ({
      distinctId: posthog.get_distinct_id(),
      sessionReplayUrl: posthog.get_session_replay_url(),
    }),
    [],
  );

  const schema = form?.schema as unknown as FormSchema | undefined;
  const waitsForUser = userLoading && !!schema && seedsFromMember(schema);

  useHoldsDrawnCopy(loading || waitsForUser);

  if (loading || !form || !schema || waitsForUser) {
    return (
      <div className="flex flex-col justify-center items-center p-6 border border-zinc-200 rounded-md">
        {loading || waitsForUser ? (
          <Spinner />
        ) : (
          <p className="text-red-500">
            {formError?.message ?? "Error loading form"}
          </p>
        )}
      </div>
    );
  }

  const intro = followUpFormIntro(followUpForm, form.title);

  return (
    <Card
      style={border ? CardStyle.WhiteBorder : CardStyle.White}
      className="p-4 sm:p-6"
    >
      {intro.shown && (
        <Card style={CardStyle.Alert} className="mb-3 border-none rounded-md">
          <p className="font-semibold">{intro.title}</p>
          {intro.hasInstructions && (
            <div className="mt-1">
              <AppMarkdownWrapper
                markdownContent={followUpForm.instructions ?? ""}
              />
            </div>
          )}
        </Card>
      )}
      <div className="w-full">
        <FormRenderer
          key={formInstanceKey}
          form={schema}
          id={form.id}
          formSnapshotId={form.formSnapshotId}
          actionId={actionId}
          onSubmit={handleSubmit}
          persistKey={followUpPersistKey(followUpForm.id)}
          userId={user?.id}
          user={user}
          userLoading={userLoading}
          loadCurrentUserLocation={!!user}
          onFormStarted={() => {}}
          renderFormAsCompleted={false}
          publicAction={false}
          followUp
          phDistinctId={distinctId}
          sessionReplayUrl={sessionReplayUrl}
        />
      </div>
      {error && (
        <Card
          style={border ? CardStyle.WhiteBorder : CardStyle.White}
          className="mt-4 border-red-400! bg-red-50!"
        >
          <div className="text-red-500">{error}</div>
        </Card>
      )}
    </Card>
  );
}

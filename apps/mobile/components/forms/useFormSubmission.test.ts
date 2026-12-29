import { type FormSchema } from "@alliance/common/forms/form-schema";
import { SourceHistoriesStatus } from "@alliance/shared/forms/useVariableSourceHistories";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { act, renderHook } from "@testing-library/react";
import { useFormSubmission } from "./useFormSubmission";

const schema: FormSchema = { pages: [], outputViews: [] };

it("takes no submit or second withdrawal until the first is answered", async () => {
  const answer = Promise.withResolvers<boolean>();
  const onSubmit = jest.fn(async () => true);
  const onAbandonAction = jest.fn(() => answer.promise);
  const { result } = renderHook(
    () =>
      useFormSubmission({
        readOnly: false,
        uploadingImages: false,
        onSubmit,
        onAbandonAction,
        formSnapshotId: 1,
        actionId: 1,
        schema,
        sourceHistories: {
          status: SourceHistoriesStatus.Ready,
          sources: new Map(),
        },
        visibilityValidatorResults: {},
        fieldLookup: new Map(),
        formData: {},
        effectiveFormData: {},
        publicAnswers: {},
        validateAllPages: async () => ({
          isValid: true,
          firstInvalidPageIndex: null,
        }),
        pauseSyncing: () => {},
        resumeSyncing: () => {},
        clearStoredDraft: () => {},
      }),
    queryWrapper(),
  );
  const choice = { outOfTime: true, isMoral: false, reason: "" };
  let withdrawn: Promise<boolean> | undefined;
  act(() => {
    withdrawn = result.current.handleAbandon(choice);
  });
  expect(result.current.submitting).toBe(true);
  await act(() => result.current.submit());
  expect(await result.current.handleAbandon(choice)).toBe(false);
  expect(onSubmit).not.toHaveBeenCalled();
  expect(onAbandonAction).toHaveBeenCalledTimes(1);

  await act(async () => answer.resolve(false));
  expect(await withdrawn).toBe(false);
  expect(result.current.submitting).toBe(false);
});

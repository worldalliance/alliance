import { type FormSchema } from "@alliance/common/forms/form-schema";
import { useMemo } from "react";
import { type FormDto } from "../client";
import { parseFormSchema } from "../parsed-dtos";
import { useAction } from "./useAction";
import { useTaskForm } from "./useTaskForm";

export enum KoraFormStatus {
  Loading = "loading",
  /** The action or its form couldn't load, or this build can't read the form. */
  Failed = "failed",
  NoForm = "noForm",
  Ready = "ready",
}

export type KoraForm =
  | { status: KoraFormStatus.Loading }
  | { status: KoraFormStatus.Failed; retry: () => void; retrying: boolean }
  | { status: KoraFormStatus.NoForm }
  | { status: KoraFormStatus.Ready; form: FormDto; schema: FormSchema };

/** A Kora review action's task form, whose pages are its intro and wrap-up. Once loaded, it stays through a failed refetch. */
export function useKoraForm(
  actionId: number | null,
  { enabled = true }: { enabled?: boolean } = {},
): KoraForm {
  const action = useAction(actionId, { enabled });
  const taskFormId = action.data?.taskFormId ?? null;
  const form = useTaskForm(taskFormId, { enabled });
  const parsed = useMemo(
    () => (form.data ? parseFormSchema(form.data.schema) : null),
    [form.data],
  );
  const failed = (query: typeof action | typeof form): KoraForm => ({
    status: KoraFormStatus.Failed,
    retry: () => void query.refetch(),
    retrying: query.isFetching,
  });
  if (!action.data) {
    return action.isError ? failed(action) : { status: KoraFormStatus.Loading };
  }
  if (taskFormId === null) return { status: KoraFormStatus.NoForm };
  if (!form.data || !parsed) {
    return form.isError ? failed(form) : { status: KoraFormStatus.Loading };
  }
  return parsed.ok
    ? {
        status: KoraFormStatus.Ready,
        form: form.data,
        schema: parsed.value,
      }
    : failed(form);
}

import { formSchema } from "@alliance/common/forms/form-schema";
import { koraIntroHasContent } from "@alliance/common/forms/kora-intro";
import { useMemo } from "react";
import { useAction } from "./useAction";
import { useTaskForm } from "./useTaskForm";

/**
 * Whether a Kora review action opens on the built-in intro pages rather than
 * its task form's, as the review's intro gate decides: null while loading, and
 * false when its details or form fail to load or this build can't read the form.
 */
export function useKoraBuiltInIntro(actionId: number | null): boolean | null {
  const action = useAction(actionId);
  const taskFormId = action.data?.taskFormId ?? null;
  const form = useTaskForm(taskFormId);
  const failed =
    (action.isError && !action.data) || (form.isError && !form.data);
  return useMemo(() => {
    if (failed) return false;
    if (!action.data) return null;
    if (taskFormId === null) return true;
    if (!form.data) return null;
    const schema = formSchema.safeParse(form.data.schema);
    return schema.success && !koraIntroHasContent(schema.data);
  }, [failed, action.data, taskFormId, form.data]);
}

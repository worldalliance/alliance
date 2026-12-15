import { formSchema } from "@alliance/common/forms/form-schema";
import { koraIntroHasContent } from "@alliance/common/forms/kora-intro";
import { useMemo } from "react";
import { useAction } from "./useAction";
import { useTaskForm } from "./useTaskForm";

/**
 * Whether a Kora review action opens on the built-in intro pages rather than
 * its task form's, as the review's intro gate decides; null while loading.
 */
export function useKoraBuiltInIntro(actionId: number | null): boolean | null {
  const action = useAction(actionId);
  const taskFormId = action.data?.taskFormId ?? null;
  const form = useTaskForm(taskFormId);
  return useMemo(() => {
    if (!action.data) return null;
    if (taskFormId === null) return true;
    if (!form.data) return null;
    const schema = formSchema.safeParse(form.data.schema);
    return schema.success ? !koraIntroHasContent(schema.data) : null;
  }, [action.data, taskFormId, form.data]);
}

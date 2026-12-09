import {
  koraIntroConditions,
  KoraIntroGap,
  koraIntroQuestions,
  koraIntroUnfilled,
  TASK_FORM_IS_KORA_INTRO,
} from "@alliance/common/forms/kora-intro";
import { useAdminTaskForm } from "@alliance/shared/lib/useTaskForm";
import { FormBuilder } from "../../../components/FormBuilder";
import { Banner, BannerTone } from "../../../ui/templates/Banner";
import { taskFormWithSchema } from "../../action-dashboard/useActionReporting";
import type { TaskTabProps } from "../taskTabs";

/**
 * The builder takes the tab's full width and height. Saving a form stores a
 * new snapshot that members get on their next load, whatever the task's phase
 * (`server/src/tasks/tasks.controller.ts` `updateFormAdmin`).
 */
export function FormTab({
  task,
  editor,
}: Pick<TaskTabProps, "task" | "editor">) {
  const draft = task.status === "draft";
  const koraIntro = TASK_FORM_IS_KORA_INTRO[task.taskKind];
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Banner tone={draft ? BannerTone.Info : BannerTone.Warning}>
        {draft
          ? "Forms have no draft or publish step: a save is stored at once, and members get it on their next load once they can see this task."
          : "Forms have no draft or publish step: a save here is live for members on their next load of this task."}
      </Banner>
      {koraIntro && <KoraIntroBanners taskFormId={task.taskFormId} />}
      <FormBuilder
        formId={task.taskFormId ?? undefined}
        setFormId={editor.setTaskFormId}
        actionName={task.name}
        task={{ id: task.id, name: task.name }}
        taskFlow
      />
    </div>
  );
}

const GAP_EFFECT: Record<KoraIntroGap, string> = {
  [KoraIntroGap.Variable]: "shows its variables' names, not their values",
  [KoraIntroGap.MemberData]: "shows empty",
};

function KoraIntroBanners({ taskFormId }: { taskFormId: number | null }) {
  const schema =
    taskFormWithSchema(useAdminTaskForm(taskFormId))?.schema ?? null;
  const questions = schema ? koraIntroQuestions(schema) : [];
  const conditions = schema ? koraIntroConditions(schema) : [];
  const unfilled = schema ? koraIntroUnfilled(schema) : [];
  return (
    <>
      <Banner>
        This form is the intro members read before reviewing. With no content,
        they get the built-in Kora intro. It can only show content: members
        never see questions.
      </Banner>
      {questions.length > 0 && (
        <Banner tone={BannerTone.Danger}>
          <p>
            Remove these questions. The task can't launch while its form has
            any.
          </p>
          <ul className="mt-1 list-disc pl-5">
            {questions.map(({ pageNumber, label }, index) => (
              <li key={index}>
                Page {pageNumber}: {label ?? "Untitled question"}
              </li>
            ))}
          </ul>
        </Banner>
      )}
      {conditions.length > 0 && (
        <Banner tone={BannerTone.Warning}>
          <p>
            The intro ignores show and hide conditions: every member sees these.
          </p>
          <ul className="mt-1 list-disc pl-5">
            {conditions.map(({ pageNumber, block }, index) => (
              <li key={index}>
                Page {pageNumber}: {block ?? "the whole page"}
              </li>
            ))}
          </ul>
        </Banner>
      )}
      {unfilled.length > 0 && (
        <Banner tone={BannerTone.Warning}>
          <p>
            The intro loads no answers, variables or location, so these show
            differently from the form.
          </p>
          <ul className="mt-1 list-disc pl-5">
            {unfilled.map(({ pageNumber, block, gap }, index) => (
              <li key={index}>
                Page {pageNumber}: {block}, which {GAP_EFFECT[gap]}
              </li>
            ))}
          </ul>
        </Banner>
      )}
    </>
  );
}

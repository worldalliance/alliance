import {
  isQuestionField,
  type AnyField,
  type FormSchema,
  type FormValue,
  type PageItem,
} from "@alliance/common/forms/form-schema";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getFallbackVisiblePageIndex,
  getNextVisiblePageIndex,
  getPreviousVisiblePageIndex,
  resolveDisplayBlockForUser,
} from "../formrenderer";
import { taskFlow } from "../lib/copy";
import { useMarkTaskCompleting } from "../lib/TaskFlowCompletionContext";
import { type FormVisibility } from "../useFormRenderer";
import {
  buildFlowScreens,
  flowProgress,
  flowResumeIndex,
  visibleFlowScreenIndices,
  withoutEmptySections,
} from "./flowScreens";
import { type SubmitOutcome } from "./submitOutcome";
import { type FlowPosition } from "./useFlowPosition";
import { useTaskOutline } from "./useTaskOutline";
import { SourceHistoriesStatus } from "./useVariableSourceHistories";
import { type VariableInputsGate } from "./variableInputsGate";

export enum FlowStage {
  Closed = "closed",
  Screens = "screens",
  Complete = "complete",
}

const IS_OPEN: Record<FlowStage, boolean> = {
  [FlowStage.Closed]: false,
  [FlowStage.Screens]: true,
  [FlowStage.Complete]: false,
};

export enum TaskFlowMode {
  Live = "live",
  /** A staff preview. */
  Preview = "preview",
  /** A task the member can't complete, shown without answers to change. */
  ReadOnly = "readOnly",
  /** The member's submitted response, walked through again. */
  Revisit = "revisit",
}

/** What a flow may do in each mode, for useTaskFlow and both platforms' form state. */
export const TASK_FLOW_MODE_RULES: Record<
  TaskFlowMode,
  {
    /** Answers save as a draft, the screen persists, and Submit records the completion. */
    records: boolean;
    /** Inputs show the answers but can't change them, so Next doesn't check them. */
    readOnly: boolean;
    /** The member can withdraw from the action. */
    withdraws: boolean;
    /** The card outlines the task's steps by their page headers. */
    outline: boolean;
    beginLabel: string;
    /** The begin label once the member has started. */
    resumeLabel: string;
    lastLabel: string;
    /** The completion screen offers the form's share card, made from the member's response. */
    sharesCard: boolean;
  }
> = {
  [TaskFlowMode.Live]: {
    records: true,
    readOnly: false,
    withdraws: true,
    outline: true,
    beginLabel: taskFlow.begin,
    resumeLabel: taskFlow.continue,
    lastLabel: taskFlow.submit,
    sharesCard: true,
  },
  [TaskFlowMode.Preview]: {
    records: false,
    readOnly: false,
    withdraws: false,
    outline: true,
    beginLabel: taskFlow.begin,
    resumeLabel: taskFlow.continue,
    lastLabel: taskFlow.submit,
    sharesCard: false,
  },
  [TaskFlowMode.ReadOnly]: {
    records: false,
    readOnly: true,
    withdraws: false,
    outline: false,
    beginLabel: taskFlow.view,
    resumeLabel: taskFlow.view,
    lastLabel: taskFlow.done,
    sharesCard: false,
  },
  [TaskFlowMode.Revisit]: {
    records: false,
    readOnly: true,
    withdraws: false,
    outline: false,
    beginLabel: taskFlow.view,
    resumeLabel: taskFlow.view,
    lastLabel: taskFlow.done,
    sharesCard: true,
  },
};

export function taskFlowMode(params: {
  submitted: boolean;
  disabled: boolean;
  preview: boolean;
  completable: boolean;
}): TaskFlowMode {
  const { submitted, disabled, preview, completable } = params;
  if (submitted) return TaskFlowMode.Revisit;
  if (disabled) return TaskFlowMode.ReadOnly;
  if (preview) return TaskFlowMode.Preview;
  return completable ? TaskFlowMode.Live : TaskFlowMode.ReadOnly;
}

const UNSAVED_POSITION: FlowPosition = {
  screenIndex: null,
  loaded: true,
  save: () => {},
  clear: () => {},
};

export type TaskFlowFormState = Pick<
  FormVisibility,
  | "visiblePageIndices"
  | "isElementCurrentlyVisible"
  | "visibilitySettled"
  | "visibilityFailed"
  | "validateFieldValue"
  | "effectiveFormData"
  | "variableValues"
  | "variablesError"
> & {
  schema: FormSchema;
  draftSettled: boolean;
  draftFailed: boolean;
  /** Whether the place a page may name is still loading. */
  currentUserLocationLoading: boolean;
  gate: VariableInputsGate;
  activeUserKey: string | undefined;
  currentPageIndex: number;
  setCurrentPageIndex: (pageIndex: number) => void;
  /** Validates the fields of one flow screen, showing their errors. */
  validateScreenFields: (fields: AnyField[]) => Promise<boolean>;
  submit: () => Promise<SubmitOutcome>;
};

const GATE_SETTLED: Record<SourceHistoriesStatus, boolean> = {
  [SourceHistoriesStatus.Loading]: false,
  [SourceHistoriesStatus.Failed]: true,
  [SourceHistoriesStatus.SourceDeleted]: true,
  [SourceHistoriesStatus.Ready]: true,
};

/** Whether everything that fills a form has loaded or failed for good. */
export const formInputsSettled = (form: TaskFlowFormState): boolean =>
  form.draftSettled &&
  (form.visibilitySettled || form.visibilityFailed) &&
  !form.currentUserLocationLoading &&
  GATE_SETTLED[form.gate.status];

/** Whether everything that picks a flow's first screen, and fills it, has loaded or, for all but visibility, failed for good. */
export const flowInputsSettled = (form: TaskFlowFormState): boolean =>
  formInputsSettled(form) && form.visibilitySettled;

/** The name a form's drawing is kept under with `KeepDrawn`. */
export const formDrawingName = (form: {
  id: number;
  persistKey?: string | null;
}) => `form-${form.id}-${form.persistKey ?? ""}`;

/**
 * The full-screen task flow's stage and screen, over the form's own answer
 * state. Screens come from `buildFlowScreens`, one per form page.
 */
export function useTaskFlow(params: {
  actionId: number;
  mode: TaskFlowMode;
  form: TaskFlowFormState;
  position: FlowPosition;
  /** Closes the flow with the platform's exit animation, on Back from the first screen and when a read-only flow's last screen is done. */
  onExit: () => void;
}) {
  const { actionId, mode, form, onExit } = params;
  const rules = TASK_FLOW_MODE_RULES[mode];
  const position = rules.records ? params.position : UNSAVED_POSITION;
  const [stage, setStage] = useState(FlowStage.Closed);
  const [screenIndex, setScreenIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submittedAnswers, setSubmittedAnswers] = useState<Record<
    string,
    FormValue
  > | null>(null);
  useMarkTaskCompleting({
    actionId,
    completing: rules.records && (submitting || stage === FlowStage.Complete),
  });

  const screens = useMemo(() => buildFlowScreens(form.schema), [form.schema]);
  const { isElementCurrentlyVisible, activeUserKey } = form;
  const isElementVisible = useCallback(
    (element: PageItem) =>
      isElementCurrentlyVisible(
        isQuestionField(element)
          ? element
          : resolveDisplayBlockForUser(element, activeUserKey),
      ),
    [isElementCurrentlyVisible, activeUserKey],
  );
  const visibleIndices = useMemo(
    () =>
      visibleFlowScreenIndices({
        screens,
        visiblePageIndices: form.visiblePageIndices,
        isElementVisible,
      }),
    [screens, form.visiblePageIndices, isElementVisible],
  );

  const screen = screens[screenIndex];
  const visibleScreen = useMemo(
    () =>
      screen && {
        ...screen,
        elements: withoutEmptySections(screen.elements, isElementVisible),
      },
    [screen, isElementVisible],
  );
  const nextIndex = getNextVisiblePageIndex(visibleIndices, screenIndex);
  const previousIndex = getPreviousVisiblePageIndex(
    visibleIndices,
    screenIndex,
  );
  const screenFields = screen?.elements.filter(isQuestionField) ?? [];
  const nextReady =
    rules.readOnly ||
    (form.visibilitySettled &&
      screenFields.every(
        (field) =>
          !isElementCurrentlyVisible(field) ||
          form.validateFieldValue(field, form.effectiveFormData[field.id]) ===
            null,
      ));
  // Both set on each move rather than derived, so answering doesn't move the
  // bar or take the auto-save note away mid-step.
  const [pastFirstStep, setPastFirstStep] = useState(false);
  const [progress, setProgress] = useState(0);
  const showProgressAt = (index: number, { forward }: { forward: boolean }) => {
    // Before visibility settles the step list is still missing pages, and a
    // share written from it would stick; the effect below writes it instead.
    if (!form.visibilitySettled) return;
    const reached = flowProgress({ visibleIndices, screenIndex: index });
    setProgress((shown) => (forward ? Math.max(shown, reached) : reached));
  };

  useEffect(() => {
    if (!form.visibilitySettled || !IS_OPEN[stage]) return;
    setProgress(flowProgress({ visibleIndices, screenIndex }));
  }, [form.visibilitySettled]);

  // Back and close count as moves, so a step awaited before them doesn't
  // carry the member anywhere afterwards.
  const moves = useRef(0);
  const close = useCallback(() => {
    moves.current += 1;
    setStage(FlowStage.Closed);
  }, []);

  const goTo = (index: number, { forward }: { forward: boolean }) => {
    setScreenIndex(index);
    setPastFirstStep(visibleIndices.indexOf(index) > 0);
    form.setCurrentPageIndex(screens[index].pageIndex);
    position.save(index);
    showProgressAt(index, { forward });
    setStage(FlowStage.Screens);
  };

  const complete = () => {
    position.clear();
    setSubmittedAnswers(form.effectiveFormData);
    setStage(FlowStage.Complete);
  };

  const submit = async () => {
    switch (mode) {
      case TaskFlowMode.ReadOnly:
        onExit();
        return;
      case TaskFlowMode.Preview:
      case TaskFlowMode.Revisit:
        complete();
        return;
      case TaskFlowMode.Live:
        break;
      default:
        throw new Error(`unknown task flow mode: ${mode satisfies never}`);
    }
    const since = moves.current;
    setSubmitting(true);
    try {
      const outcome = await form.submit();
      if (outcome.submitted) {
        complete();
        return;
      }
      if (moves.current !== since) return;
      const invalidScreen = visibleIndices.find(
        (i) => screens[i].pageIndex === outcome.firstInvalidPageIndex,
      );
      if (invalidScreen !== undefined) goTo(invalidScreen, { forward: true });
    } finally {
      setSubmitting(false);
    }
  };

  const advancing = useRef(false);
  const advance = async (step: () => Promise<void>) => {
    if (advancing.current || !form.visibilitySettled) return;
    advancing.current = true;
    try {
      await step();
    } finally {
      advancing.current = false;
    }
  };

  const savedScreen = position.screenIndex;
  // Begin reopens here once visibility settles, and the outline marks the
  // steps before it done, so the green steps match the screen Begin opens.
  const resumeAt =
    savedScreen !== null && visibleIndices.includes(savedScreen)
      ? savedScreen
      : flowResumeIndex({
          screens,
          visibleIndices,
          pageIndex: form.currentPageIndex,
        });

  /** Opens the flow where the member left off; it never submits on its own. */
  const begin = () => {
    if (!position.loaded) {
      console.error("Task flow began before its saved screen loaded");
      return;
    }
    if (!form.visibilitySettled) {
      // Until visibility settles the saved screen may not show as visible yet,
      // and falling back would save over it. The draft's page may not show as
      // visible yet either, and the fallback would move the draft off it.
      if (savedScreen !== null && screens[savedScreen] !== undefined) {
        goTo(savedScreen, { forward: false });
      } else {
        setBeginOnSettle(true);
      }
      return;
    }
    if (resumeAt === null) {
      console.error("Task flow has no visible screen to open");
      return;
    }
    goTo(resumeAt, { forward: false });
  };

  const [beginOnSettle, setBeginOnSettle] = useState(false);
  useEffect(() => {
    if (!beginOnSettle || !form.visibilitySettled) return;
    setBeginOnSettle(false);
    begin();
  }, [beginOnSettle, form.visibilitySettled]);

  const back = () => {
    moves.current += 1;
    if (previousIndex !== null) goTo(previousIndex, { forward: false });
    else onExit();
  };

  // `begin` can open the flow before visibility settles; settling, or a later
  // answer, may hide the open screen.
  const stranded =
    form.visibilitySettled &&
    stage === FlowStage.Screens &&
    !visibleIndices.includes(screenIndex);
  useEffect(() => {
    if (!stranded) return;
    const fallback = getFallbackVisiblePageIndex(visibleIndices, screenIndex);
    if (fallback !== null) goTo(fallback, { forward: true });
    else onExit();
  }, [stranded]);

  const nextIsLast = nextIndex === null;
  const outline = useTaskOutline({
    enabled: rules.outline && form.schema.taskOutline !== false,
    form,
    screens,
    visibleIndices,
    resumeAt: position.loaded ? resumeAt : undefined,
  });

  const next = () =>
    advance(async () => {
      const since = moves.current;
      if (!rules.readOnly && !(await form.validateScreenFields(screenFields))) {
        return;
      }
      if (moves.current !== since) return;
      if (nextIndex === null) await submit();
      else goTo(nextIndex, { forward: true });
    });

  return {
    stage,
    open: IS_OPEN[stage],
    screen: visibleScreen,
    screenIndex,
    outline,
    progressSaved:
      rules.records && stage === FlowStage.Screens && pastFirstStep,
    nextLabel: nextIsLast ? rules.lastLabel : taskFlow.next,
    nextIsLast,
    beginLabel:
      position.screenIndex !== null ||
      form.currentPageIndex > (form.visiblePageIndices[0] ?? 0)
        ? rules.resumeLabel
        : rules.beginLabel,
    nextReady,
    progress,
    submittedAnswers,
    begin,
    back,
    next,
    close,
  };
}

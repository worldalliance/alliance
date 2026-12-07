import {
  flowScreenTitle,
  missingHeaderWarning,
  type FlowScreen,
} from "@alliance/shared/forms/flowScreens";
import { draftSaveFailed, taskFlow } from "@alliance/shared/lib/copy";
import { cn } from "@alliance/shared/styles/util";
import { FormElements } from "@alliance/sharedweb/forms/FormElements";
import { type WebFormState } from "@alliance/sharedweb/forms/useWebFormState";
import { ModalTitle } from "@alliance/sharedweb/ui/Modal";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useEffect, type ReactNode, type RefObject } from "react";
import FlowButton, { FlowButtonKind } from "./FlowButton";

export const FLOW_COLUMN = "mx-auto w-full max-w-[640px] px-4";

/**
 * A scrollbar appearing, as when a list opens below a field, mustn't shift the
 * column. From a 674px window, the 640px column plus two 17px scrollbars, both
 * edges keep it centred and level with the header and footer; the scroll area
 * is as wide as that, since the collapsed nav leaves the panel at least 692px
 * from md up. Narrower, one edge keeps its left side level with theirs, up to
 * half a scrollbar off from a 640px window.
 */
export const FLOW_SCROLL =
  "overflow-y-auto [scrollbar-gutter:stable] min-[674px]:[scrollbar-gutter:stable_both-edges]";

export function TaskFlowTitle({ children }: { children: ReactNode }) {
  return (
    <ModalTitle className="mt-2 mb-4 text-3xl font-semibold text-zinc-900">
      {children}
    </ModalTitle>
  );
}

export function TaskFlowPage({
  scrollRef,
  footer,
  children,
}: {
  scrollRef?: RefObject<HTMLDivElement | null>;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        className={cn("min-h-0 flex-1 overscroll-contain", FLOW_SCROLL)}
      >
        <div className={cn(FLOW_COLUMN, "pb-6")}>{children}</div>
      </div>
      {footer ? (
        <div className="border-t border-zinc-100 py-3">
          <div className={cn(FLOW_COLUMN, "flex flex-col gap-y-3")}>
            {footer}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function TaskFlowScreen({
  form,
  screen,
  nextReady,
  nextLabel,
  nextIsLast,
  error,
  scrollRef,
  onBack,
  onNext,
}: {
  form: WebFormState;
  screen: FlowScreen;
  nextReady: boolean;
  nextLabel: string;
  nextIsLast: boolean;
  error: string | null;
  scrollRef: RefObject<HTMLDivElement | null>;
  onBack: () => void;
  onNext: () => void;
}) {
  const title = flowScreenTitle({
    screen,
    form,
  });

  useEffect(() => {
    if (import.meta.env.MODE === "development" && !screen.heading) {
      console.warn(missingHeaderWarning(screen, title));
    }
  }, [screen, title]);

  return (
    <form
      ref={form.formRef}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onNext();
      }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <TaskFlowPage
        scrollRef={scrollRef}
        footer={
          <>
            {form.saveFailed ? (
              <p className="text-sm text-amber-600">{draftSaveFailed}</p>
            ) : null}
            {error ? <p className="text-sm text-red-500">{error}</p> : null}
            <div className="flex gap-x-3">
              <FlowButton
                kind={FlowButtonKind.Secondary}
                type="button"
                className="flex-1"
                disabled={form.submitting}
                onClick={onBack}
                iconLeft={ArrowLeft}
              >
                {taskFlow.back}
              </FlowButton>
              <FlowButton
                kind={FlowButtonKind.Primary}
                type="submit"
                className={cn("flex-1", !nextReady && "opacity-50")}
                loading={form.submitting}
                disabled={form.imageUpload.uploadingAny}
                iconRight={nextIsLast ? Check : ArrowRight}
              >
                {nextLabel}
              </FlowButton>
            </div>
          </>
        }
      >
        <TaskFlowTitle>{title}</TaskFlowTitle>
        <div className="space-y-6">
          <FormElements form={form} elements={screen.elements} />
        </div>
      </TaskFlowPage>
    </form>
  );
}

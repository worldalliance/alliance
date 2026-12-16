import type { DisplayBlock } from "@alliance/common/forms/display-blocks";
import {
  isDisplayBlock,
  type FormSchema,
  type Page,
  type PageItem,
} from "@alliance/common/forms/form-schema";
import { koraFormParts } from "@alliance/common/forms/kora-intro";
import {
  isElementCurrentlyVisible,
  type ConditionExtras,
} from "@alliance/common/forms/visibility";
import { getVisiblePageIndices } from "@alliance/shared/formrenderer";
import {
  buildFlowScreens,
  visibleFlowScreenIndices,
  withoutEmptySections,
} from "@alliance/shared/forms/flowScreens";
import { usePreviousAnswerSources } from "@alliance/shared/forms/usePreviousAnswerSources";
import {
  referencedValidatorIds,
  useVisibilityValidatorResults,
} from "@alliance/shared/forms/useVisibilityValidatorResults";
import { useVisibilityContext } from "@alliance/shared/lib/useVisibilityContext";
import { useDeviceType } from "@alliance/sharedweb/forms/useDeviceType";
import { useMemo } from "react";

export type KoraFormIntroPage = {
  id: string;
  blocks: DisplayBlock[];
  isVisible: (element: PageItem) => boolean;
};

type DisplayOnlySchema = Omit<FormSchema, "pages"> & {
  pages: (Omit<Page, "fields"> & { fields: DisplayBlock[] })[];
};

export enum KoraIntroStatus {
  Loading = "loading",
  Failed = "failed",
  Ready = "ready",
}

export type KoraIntroPages =
  | { status: KoraIntroStatus.Loading }
  | { status: KoraIntroStatus.Failed }
  | { status: KoraIntroStatus.Ready; pages: KoraFormIntroPage[] };

const NO_ANSWERS = {};

/** The form's pages of display blocks that the signed-in member's conditions show, as the task flow would show them. */
function koraIntroPagesFor(
  schema: DisplayOnlySchema,
  extras: ConditionExtras,
): KoraFormIntroPage[] {
  const { pages } = schema;
  const isVisible = (element: PageItem) =>
    isElementCurrentlyVisible(element, NO_ANSWERS, extras);
  const screens = buildFlowScreens(schema);
  return visibleFlowScreenIndices({
    screens,
    visiblePageIndices: getVisiblePageIndices(pages, NO_ANSWERS, extras),
    isElementVisible: isVisible,
  }).map((index) => {
    const { heading, elements } = screens[index];
    const kept = new Set(withoutEmptySections(elements, isVisible));
    const page = pages[index];
    return {
      id: page.id,
      blocks: page.fields.filter(
        (block) => block === heading || kept.has(block),
      ),
      isVisible,
    };
  });
}

/** A Kora review action's intro pages for the signed-in member. Remount to retry a failed load. */
export function useKoraIntroPages(
  form: FormSchema,
  { acceptsCachedContext = false }: { acceptsCachedContext?: boolean } = {},
): KoraIntroPages {
  // Without the questions, or the pages that hold only questions, whose conditions the intro never evaluates, so what only they need isn't loaded.
  const schema = useMemo(
    () => ({
      ...form,
      pages: koraFormParts(form)
        .intro.map((page) => ({
          ...page,
          fields: page.fields.filter(isDisplayBlock),
        }))
        .filter((page) => page.fields.length > 0),
    }),
    [form],
  );
  const { effectiveDeviceType } = useDeviceType({ readOnly: false });
  const context = useVisibilityContext(schema, {
    enabled: true,
    acceptsCached: acceptsCachedContext,
  });
  const validators = useVisibilityValidatorResults({
    schema,
    readOnly: false,
    signedIn: true,
  });
  const previous = usePreviousAnswerSources({
    schema,
    signedIn: true,
    conditionsOnly: true,
  });

  if (context.failed || validators.failed || previous.previousAnswersFailed) {
    return { status: KoraIntroStatus.Failed };
  }
  if (
    context.isLoading ||
    previous.previousAnswersPending ||
    referencedValidatorIds(schema).some((id) => !(id in validators.results))
  ) {
    return { status: KoraIntroStatus.Loading };
  }
  return {
    status: KoraIntroStatus.Ready,
    pages: koraIntroPagesFor(schema, {
      ...context,
      deviceType: effectiveDeviceType,
      visibilityValidatorResults: validators.results,
      previousAnswerData: previous.previousAnswerData,
    }),
  };
}

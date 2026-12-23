import type { RadioField } from "@alliance/common/forms/form-schema";
import {
  actionCardsFailed,
  ActionCardsStatus,
  optionContribution,
  optionMonth,
  optionUpdate,
  useActionCardOptions,
  useActionCards,
  type ActionCardsState,
} from "@alliance/shared/forms/useActionCards";
import { useBoundedIndex } from "@alliance/shared/lib/useBoundedIndex";
import { cn } from "@alliance/shared/styles/util";
import { useMemo } from "react";
import Button, { ButtonColor } from "../ui/Button";
import { PeekCarousel, TWO_UP_SLIDE_WIDTH } from "../ui/PeekCarousel";
import { UpdateCard } from "../ui/UpdateCard";
import type { ChoiceInputProps } from "./ChoiceFields";
import {
  RenderLabel,
  useQuestionLabelId,
  ValidationMessage,
} from "./fieldParts";

/**
 * A radio field shown as the projects' latest update cards. With a favorite
 * button, the card whose button the member presses is the answer.
 */
export function ActionCardsField({
  field,
  value,
  onChange,
  disabled,
  errorMessage,
  labelRightAddon,
  isOutputView,
  hideLabel,
  required,
  randomizationKey,
  disableOptionRandomization,
}: ChoiceInputProps<RadioField>) {
  const labelId = useQuestionLabelId(field);
  const state = useActionCards(field);
  const options = useActionCardOptions({
    field,
    value,
    isOutputView,
    randomizationKey,
    disableOptionRandomization,
  });
  const keys = useMemo(() => options.map(({ value }) => value), [options]);
  const { index, setIndex } = useBoundedIndex(keys, `actionCards:${field.id}`);
  const pick =
    field.favoriteButton && onChange && !disabled && !isOutputView
      ? onChange
      : null;

  return (
    <div className="space-y-2">
      <RenderLabel
        field={field}
        labelId={labelId}
        error={errorMessage}
        labelRightAddon={labelRightAddon}
        isOutputView={isOutputView}
        hideLabel={hideLabel}
        required={required}
      />
      {state.status === ActionCardsStatus.Failed && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-600">
          <p role="status">{actionCardsFailed({ canPick: !!pick })}</p>
          <Button
            color={ButtonColor.Grey}
            size="small"
            disabled={state.retrying}
            onClick={state.retry}
          >
            Try again
          </Button>
        </div>
      )}
      <div aria-labelledby={labelId} role="group">
        <PeekCarousel
          count={options.length}
          index={index}
          onIndexChange={setIndex}
          slideKey={(position) => keys[position]}
          itemName="project"
          slideWidth={TWO_UP_SLIDE_WIDTH}
          peekInteractive
          renderSlide={(position) => (
            <ProjectCard
              state={state}
              option={options[position]}
              selected={value === options[position].value}
              showContribution={!!field.showContributions && !isOutputView}
              onPick={
                pick &&
                (() =>
                  // A second press on the favorite takes it back.
                  pick(
                    value === options[position].value
                      ? ""
                      : options[position].value,
                  ))
              }
            />
          )}
        />
      </div>
      <ValidationMessage message={errorMessage} />
    </div>
  );
}

function ProjectCard({
  state,
  option,
  selected,
  showContribution,
  onPick,
}: {
  state: ActionCardsState;
  option: RadioField["options"][number];
  selected: boolean;
  showContribution: boolean;
  onPick: (() => void) | null;
}) {
  const contribution = showContribution
    ? optionContribution({ state, option })
    : null;
  return (
    <UpdateCard
      update={optionUpdate({ state, option })}
      selected={selected}
      contribution={contribution}
      compact
      dateLabel={optionMonth({ state, option })}
      footerAction={
        onPick && (
          <button
            type="button"
            aria-pressed={selected}
            onClick={onPick}
            className={cn(
              "w-full cursor-pointer rounded-md border px-3 py-2 text-sm font-medium",
              selected
                ? "border-green bg-green text-white"
                : "border-zinc-300 text-zinc-700 hover:bg-zinc-50",
            )}
          >
            Favorite
          </button>
        )
      }
    />
  );
}

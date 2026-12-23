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
import { Pressable, View } from "react-native";
import HomeUpdateCard from "../HomeUpdateCard";
import LoadFailed from "../LoadFailed";
import PeekCarousel, { NARROW_PAGE_RATIO } from "../system/PeekCarousel";
import Text, { FontWeight } from "../system/Text";
import type { ChoiceInputProps } from "./ChoiceFields";
import { RenderLabel, renderValidationMessage } from "./fieldParts";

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
  isOutputView,
  hideLabel,
  required,
  randomizationKey,
  disableOptionRandomization,
}: ChoiceInputProps<RadioField>) {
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
    <View className="gap-2">
      <RenderLabel
        field={field}
        isOutputView={isOutputView}
        hideLabel={hideLabel}
        required={required}
      />
      {state.status === ActionCardsStatus.Failed && (
        <LoadFailed
          message={actionCardsFailed({ canPick: !!pick })}
          onRetry={state.retry}
          retrying={state.retrying}
        />
      )}
      <PeekCarousel
        count={options.length}
        index={index}
        onIndexChange={setIndex}
        pageRatio={NARROW_PAGE_RATIO}
        slideKey={(position) => keys[position]}
        slideLabel={(position) =>
          `Project ${position + 1} of ${options.length}`
        }
        dotLabel={(position) =>
          `Show project ${position + 1} of ${options.length}`
        }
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
      {renderValidationMessage(errorMessage)}
    </View>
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
    <HomeUpdateCard
      update={optionUpdate({ state, option })}
      selected={selected}
      contribution={contribution}
      compact
      dateLabel={optionMonth({ state, option })}
      footerAction={
        onPick && (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={onPick}
            hitSlop={8}
            className={cn(
              "w-full items-center rounded-md border px-3 py-2",
              selected
                ? "border-green bg-green"
                : "border-zinc-300 active:bg-zinc-50",
            )}
          >
            <Text
              className={cn(
                "text-sm",
                selected ? "text-white" : "text-zinc-700",
              )}
              weight={FontWeight.Medium}
            >
              Favorite
            </Text>
          </Pressable>
        )
      }
    />
  );
}

import { actionCardIds } from "@alliance/common/forms/action-cards";
import type { FormValue, RadioField } from "@alliance/common/forms/form-schema";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import {
  actionCardsGetCards,
  type ActionCardDto,
  type FormResponseOutputDto,
} from "../client";
import { markdownLine, type UpdateCardData } from "../lib/actionUpdateCard";
import { useOutputItems } from "../useOutputItems";
import { useFieldOptionSections } from "./useFieldOptionSections";

export enum ActionCardsStatus {
  Loading = "loading",
  Failed = "failed",
  Ready = "ready",
}

export type ActionCardsState =
  | { status: ActionCardsStatus.Loading }
  | { status: ActionCardsStatus.Failed; retry: () => void; retrying: boolean }
  | {
      status: ActionCardsStatus.Ready;
      /** By action id. An action the member can't see has no card. */
      cards: ReadonlyMap<number, ActionCardDto>;
    };

export function useActionCards(field: RadioField): ActionCardsState {
  const ids = actionCardIds(field);
  const { data, isError, isFetching, refetch } = useQuery({
    queryKey: ["actionCards", ids],
    queryFn: async () => {
      const { data } = await actionCardsGetCards({
        query: { ids },
        throwOnError: true,
      });
      return new Map(data.cards.map((card) => [card.actionId, card]));
    },
    enabled: ids.length > 0,
  });
  const retry = useCallback(() => void refetch(), [refetch]);
  return useMemo((): ActionCardsState => {
    if (data) return { status: ActionCardsStatus.Ready, cards: data };
    if (ids.length === 0) {
      return { status: ActionCardsStatus.Ready, cards: new Map() };
    }
    if (isError) {
      return { status: ActionCardsStatus.Failed, retry, retrying: isFetching };
    }
    return { status: ActionCardsStatus.Loading };
  }, [data, ids.length, isError, isFetching, retry]);
}

/**
 * What an option's update card shows: the project's latest update, or the
 * project itself while it has none or hasn't loaded.
 */
export function optionUpdate(params: {
  state: ActionCardsState;
  option: { value: string; label: string };
}): UpdateCardData {
  const { option } = params;
  const actionId = Number(option.value);
  const card = optionCard(params);
  if (card?.latestUpdate) return card.latestUpdate;
  return {
    id: -actionId,
    actionId,
    title: card?.name ?? option.label,
    date: null,
    cardImage: null,
    schema: {},
    actionName: card?.name ?? option.label,
    actionImage: card?.image ?? null,
    actionUsersCompleted: card?.usersCompleted,
    participantPictures: card?.participantPictures,
  };
}

export const actionCardsFailed = ({ canPick }: { canPick: boolean }) =>
  canPick
    ? "Couldn't load the project details. You can still pick a favorite."
    : "Couldn't load the project details.";

export const CONTRIBUTION_LABEL = "Your contribution";

/** The cards a field shows: every option, in its randomized order, or only the chosen one in an output view. */
export function useActionCardOptions(params: {
  field: RadioField;
  value: FormValue | undefined;
  isOutputView: boolean | undefined;
  randomizationKey: string | undefined;
  disableOptionRandomization: boolean | undefined;
}): RadioField["options"] {
  const { field, value, isOutputView } = params;
  const { randomizedOptions } = useFieldOptionSections(params);
  const options = randomizedOptions ?? field.options;
  return isOutputView
    ? options.filter((option) => option.value === value)
    : options;
}

/** The member's own output answers, as one line of plain text. */
export function useContributionText(
  contribution: FormResponseOutputDto | null | undefined,
): string | null {
  const items = useOutputItems({ submission: contribution ?? null });
  const text = items
    .flatMap((item) =>
      item.type === "field" ? [markdownLine(item.formattedValue)] : [],
    )
    .filter(Boolean)
    .join(" · ");
  return contribution && text ? text : null;
}

export function optionCard(params: {
  state: ActionCardsState;
  option: { value: string };
}): ActionCardDto | undefined {
  const { state, option } = params;
  return state.status === ActionCardsStatus.Ready
    ? state.cards.get(Number(option.value))
    : undefined;
}

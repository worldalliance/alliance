import type { Condition } from "@alliance/common/forms/visible-if-formula";
import { useCommunitiesAdmin } from "../../../../lib/useCommunitiesAdmin";
import { Select } from "../../../../ui/Select";
import { Field } from "../../../../ui/templates/Form";
import { LoadFailure } from "./RetryButton";

type GroupCondition = Extract<Condition, { kind: "inGroup" }>;

const ANY_GROUP = "any";

export function GroupRule({
  condition,
  onChange,
}: {
  condition: GroupCondition;
  onChange: (condition: GroupCondition) => void;
}) {
  const groups = useCommunitiesAdmin();
  const { communityId } = condition;
  const isMissing =
    communityId !== undefined &&
    groups.data !== undefined &&
    !groups.data.some((group) => group.id === communityId);

  return (
    <>
      <Field label="Membership">
        {(control) => (
          <Select
            {...control}
            value={String(condition.inGroup)}
            onChange={(event) =>
              onChange({ ...condition, inGroup: event.target.value === "true" })
            }
          >
            <option value="true">is in</option>
            <option value="false">is not in</option>
          </Select>
        )}
      </Field>
      {groups.isError ? (
        <LoadFailure onRetry={() => void groups.refetch()}>
          Couldn't load groups.
        </LoadFailure>
      ) : (
        <Field
          label="Group"
          help="Members waiting to sign their contract aren't in a group yet."
          error={
            isMissing
              ? "That group was deleted, so no member is in it. Pick another group or remove this rule"
              : null
          }
        >
          {(control) => (
            <Select
              {...control}
              disabled={groups.isPending}
              value={
                communityId === undefined ? ANY_GROUP : String(communityId)
              }
              onChange={(event) => {
                const { value } = event.target;
                const { communityId: _, ...rest } = condition;
                onChange(
                  value === ANY_GROUP
                    ? rest
                    : { ...rest, communityId: Number(value) },
                );
              }}
            >
              <option value={ANY_GROUP}>Any group</option>
              {communityId !== undefined && (groups.isPending || isMissing) && (
                <option value={String(communityId)}>
                  {groups.isPending
                    ? `Group ${communityId}`
                    : `Deleted group (${communityId})`}
                </option>
              )}
              {groups.data?.map((group) => (
                <option key={group.id} value={String(group.id)}>
                  {group.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}
    </>
  );
}

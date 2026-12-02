import { publicToggle } from "@alliance/shared/forms/outputPublicToggle";
import { useKoraActionOutput } from "@alliance/shared/lib/useKoraActionOutput";
import { View } from "react-native";
import { useAuth } from "../lib/AuthContext";
import { PublicToggleCheckbox } from "./forms/OutputPublicToggle";
import Text from "./system/Text";
import TaskAnswersCard from "./taskflow/TaskAnswersCard";

/** The member's Kora review output on their completed action, with the choice to keep it from other members. */
export default function KoraActionOutput({ actionId }: { actionId: number }) {
  const { user } = useAuth();
  const kora = useKoraActionOutput(actionId);
  if (!kora.output) return null;
  return (
    <View>
      <TaskAnswersCard
        className="border border-zinc-200"
        output={{ submission: kora.output }}
        user={user}
      />
      <PublicToggleCheckbox
        toggle={publicToggle({
          privateByDefault: false,
          sharePublicly: kora.sharePublicly,
        })}
        disabled={false}
        onChange={kora.setSharePublicly}
      />
      {kora.error ? (
        <Text accessibilityRole="alert" className="mt-2 text-red-500">
          {kora.error}
        </Text>
      ) : null}
    </View>
  );
}

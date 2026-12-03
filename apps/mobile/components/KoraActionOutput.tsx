import { useKoraActionOutput } from "@alliance/shared/lib/useKoraActionOutput";
import { View } from "react-native";
import { useAuth } from "../lib/AuthContext";
import TaskAnswersCard from "./taskflow/TaskAnswersCard";

/** The member's Kora review output on their completed action. Whether others see it follows their privacy setting. */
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
    </View>
  );
}

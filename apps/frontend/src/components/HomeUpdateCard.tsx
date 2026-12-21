import type { ActionUpdateDto } from "@alliance/shared/client";
import { UpdateCard } from "@alliance/sharedweb/ui/UpdateCard";
import { href } from "react-router";

/** An update card that opens the update's action. */
export default function HomeUpdateCard({
  update,
  isNew,
  onOpen,
}: {
  update: ActionUpdateDto;
  isNew: boolean;
  onOpen: (updateId: number) => void;
}) {
  return (
    <UpdateCard
      update={update}
      isNew={isNew}
      link={{
        to: href("/actions/:id", { id: update.actionId.toString() }),
        onOpen: () => onOpen(update.id),
      }}
    />
  );
}

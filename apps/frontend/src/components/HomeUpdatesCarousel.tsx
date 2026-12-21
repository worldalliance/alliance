import type { ActionUpdateDto } from "@alliance/shared/client";
import { useBoundedIndex } from "@alliance/shared/lib/useBoundedIndex";
import { PeekCarousel } from "@alliance/sharedweb/ui/PeekCarousel";
import { useMemo } from "react";
import HomeUpdateCard from "./HomeUpdateCard";
import HomeUpdatesSection from "./HomeUpdatesSection";

function Carousel({
  updates,
  isNew,
  markOpened,
}: {
  updates: ActionUpdateDto[];
  isNew: (updateId: number) => boolean;
  markOpened: (updateId: number) => void;
}) {
  const keys = useMemo(() => updates.map((u) => String(u.id)), [updates]);
  const { index, setIndex } = useBoundedIndex(keys);

  return (
    <PeekCarousel
      count={updates.length}
      index={index}
      onIndexChange={setIndex}
      slideKey={(position) => keys[position]}
      itemName="update"
      renderSlide={(position) => (
        <HomeUpdateCard
          update={updates[position]}
          isNew={isNew(updates[position].id)}
          onOpen={markOpened}
        />
      )}
    />
  );
}

export default function HomeUpdatesCarousel() {
  return (
    <HomeUpdatesSection>
      {(params) => <Carousel {...params} />}
    </HomeUpdatesSection>
  );
}

import HomeUpdateCard from "./HomeUpdateCard";
import HomeUpdatesSection from "./HomeUpdatesSection";

const SIDEBAR_UPDATES = 3;

export default function HomeUpdatesSidebar() {
  return (
    <HomeUpdatesSection>
      {({ updates, isNew, markOpened }) => (
        <ul className="flex flex-col gap-3">
          {updates.slice(0, SIDEBAR_UPDATES).map((update) => (
            <li key={update.id}>
              <HomeUpdateCard
                update={update}
                isNew={isNew(update.id)}
                onOpen={markOpened}
              />
            </li>
          ))}
        </ul>
      )}
    </HomeUpdatesSection>
  );
}

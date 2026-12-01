- **Hover state stays, motion does not.** The card keeps its hover border, shadow, and title underline. Those are state changes. The shadow fade (`transition-shadow duration-200`) and the cover zoom (`transition-transform` with `group-hover:scale-[1.03]`) are the transitions, so both go. The zoom has no resting purpose without the transition, so the scale goes with it. (agent decision)

- **The shared card is the homepage card.** `HomeUpdateCard` is what the homepage sidebar and narrow carousel render, and the same component is the full project-updates list. The transitions live on that component, so the list loses them too. Mobile cards have no hover transition to remove. (agent decision)

- **The carousel slide stays.** Below 1150px the homepage moves between cards with a transform on the carousel track, and the page dots change width with a transition. Those animate the row and the dots, not the card. (agent decision)

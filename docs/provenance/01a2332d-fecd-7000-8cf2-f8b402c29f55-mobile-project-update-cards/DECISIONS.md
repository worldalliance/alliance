- **The working-tree web card is the target.** `apps/frontend/src/components/HomeUpdateCard.tsx` already uses a solid green "New" chip, no "Read" label, and no footer rule. Mobile follows that file, including those uncommitted edits. (agent decision)

- **20rem is 300px.** The web card hides the pile with `@max-[20rem]`, and the member app sets the root font to 15px, so the cutoff is 300px. Above that, mobile shows every picture the API returns (at most three) instead of dropping to two. The overlap is Tailwind's `spacing-2` (8px), the same step as the web card's `-space-x-2`. The white edge stays a 2px border: the web card's ring is a box shadow, and the native renderer already draws this border. (agent decision)

- **Press darkens the card.** `active:bg-zinc-50` and `active:border-zinc-300` are the touch equivalent of the web hover. The title does not underline: there is no group-press variant to reach the title from the card. (agent decision)

- **The date chip gets a shadow and no blur.** The web chip uses `shadow-xs` and `backdrop-blur-sm` on `bg-white/90`. Uniwind does not implement backdrop blur on native, so the chip keeps the translucent white and gains only the shadow. (agent decision)

- **White on brand green stays, and it misses the contrast bar.** White on `rgb(98, 161, 36)` is about 3.2:1. The "New" label is 15px on mobile, so the 4.5:1 bar for ordinary text is not met. The chip uses those colours anyway so it matches the web card, which already uses them. (agent decision)

- **The arrow and the other icons are decorative.** The card is the link and its title names it, as on the web, where the arrow is `aria-hidden`. (agent decision)

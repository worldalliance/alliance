# Frontend style guide

How a screen in `apps/frontend` looks: the member app's and the public site's type, colour and buttons. Read it before designing or restyling one. A good result: a member moving from your screen to the next finds the same type, the same cards and the same buttons.

Interaction and accessibility are `agents/skills/ux-guidelines/SKILL.md`. Capitalisation is **Capitalisation** in the root `AGENTS.md`. Which document owns what, and which wins a clash, is **Which document** in that skill. The rules in this guide are the frontend's look.

Where this guide and a screen disagree, follow this guide. Change the screen, and flag what you changed to bring it into line. Where this guide is silent on type, colour or buttons, match the screen beside yours.

## Two surfaces

The package draws two products, and each keeps its own type and colour.

The member app is the logged-in product: `apps/frontend/src/pages/app/` and the components those pages use. Body text is Source Sans 3, set on every element in `apps/frontend/src/index.css`, so a member screen leaves `font-family` alone. Titles use that file's classes: `text-title-small`, `text-title`, `text-title-medium`, `text-title-large` (Literata, semibold). Monospace uses `.font-mono` in that file; the global font rule outranks Tailwind's `font-mono` utility. The page ground is `bg-page` (`--color-page`). A page whose ground is white calls `useWhiteBackground` from `apps/frontend/src/components/HtmlBackgroundManager.tsx`.

The public site is anything rendered inside `.site-root`, including `apps/frontend/src/pages/static/`, `apps/frontend/src/site/`, and the project and onboarding pages that opt into it. `apps/frontend/src/site/site.css` puts the site's type back over the app's global font rule. Body text is `--site-font-body` (TT Neoris). Oversized headings use `.site-display` (Libre Caslon Condensed). The wordmark is the only text in Libre Caslon Text, via `.font-logotype`. Pull quotes use `.site-quote`. Small labels that take the app face use `.site-sans`. Colours are the `--site-*` variables on `:root` in `index.css`. A public page calls `useSiteBackground` from the same background module.

A member screen uses the member classes and the `@theme` colours. A site screen uses `.site-root` and the `--site-*` variables. A feature stylesheet (`onboarding.css`, `fitStage.css`, `plant-based-study.css`) styles that feature.

## Colour and surfaces

Colour tokens live in the `@theme` block of `apps/frontend/src/index.css` (`page`, `grey-0` to `grey-3`, `green`, `navy`, `staff`, `ambassador`, `grouplead`) and the `--site-*` variables on `:root`. `grey-*` and `gray-*` are different scales. Member borders are `border-zinc-200`. Soft fills are `bg-white`, `bg-grey-0`, `bg-grey-1` or `bg-zinc-50`, matching the screen beside yours. `staff`, `ambassador` and `grouplead` colour those roles. Green (`--color-green`) is the accent, and a link in a sentence uses `.text-link` (that green, underlined).

A new hex, `rgb()` or `oklch()` in a component adds a colour. Use a token, or the zinc scale the member UI already uses for borders and hovers.

Member cards and panels are white, with `border-zinc-200` and `rounded` or `rounded-md`, matching the neighbour. Use `Card` from `@alliance/sharedweb/ui/Card` with a `CardStyle` from `@alliance/shared/styles/card` when one of those styles is the look.

## Buttons

A button is `Button` from `@alliance/sharedweb/ui/Button` or `NewButton` from `@alliance/sharedweb/ui/NewButton`. Both export `ButtonColor`. The names overlap and the colours differ, so a screen imports one and keeps it. Match the import the screen already has. A new screen with no neighbour uses `Button`, the one the member home's action card uses. A `<button>` takes its look from that component.

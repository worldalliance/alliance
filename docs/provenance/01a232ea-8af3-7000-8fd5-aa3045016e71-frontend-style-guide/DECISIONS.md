# Decisions

## Where the rule sits

The rule is in `apps/AGENTS.md`, beside the admin design guide. A frontend-only rule belongs in the nearest `AGENTS.md`, and the root file already sends work under `apps/**` there. The user said "agents.md" with the root file focused; this is the reading of that request. The root file stays free of a frontend-only rule.

The guide is `apps/frontend/STYLE.md`. `apps/admin/DESIGN.md` is a redesign manual for staff pages. A different name keeps this basic member-and-site guide from being read as that kind of document. No `apps/frontend/AGENTS.md`: the root file says the only nested ones are `server/` and `apps/`.

## What the guide records

The guide describes the look the frontend code already has, so a new screen can match it. The user asked for a basic guide and named no new colours, type or components. Inventing a visual system would be a product decision.

It names two surfaces, because the package draws both and they use different type and colour: the logged-in member app, and anything rendered inside `.site-root` (the public site, including project and onboarding pages that opt into it). It points at the title classes, the theme tokens, `Card`, and the two shared buttons. `Button` and `NewButton` both export `ButtonColor`, the names overlap, and the class strings differ, so a screen keeps the import it already has. A new screen with no neighbour uses `Button`, the one the member home's action card uses, so that surface stays on one button.

`agents/skills/ux-guidelines/SKILL.md` and the root capitalisation rule still apply; the guide does not repeat them. Where the guide is silent, a screen matches the one beside it. Which source wins on a disagreement is the requirement.

## Session id

This session's transcript id was not available. The provenance skill reads `CLAUDE_CODE_SESSION_ID` or `CODEX_THREAD_ID`, and reading those variables was refused. No transcript file for this chat was in the agent transcripts folder. `SESSIONS.md` records that gap instead of a guessed id.

## Generated API client

Server-derived types come from `shared/client/types.gen.ts` — import them, don't redefine.

Never hand-edit `types.gen.ts` or `sdk.gen.ts`; `bun run gen-api` from the repo root regenerates both from the server's endpoints, with the dev server up. When they're stale, write code against the types as they'll be after a regen rather than authoring stand-ins.

## jsonb fields from the server

A jsonb field shipped as a raw blob arrives in `types.gen.ts` as `{ [key: string]: unknown }`. Parse it with a zod schema once, at the API boundary, in `shared/parsed-dtos.ts`:

```ts
const parsedValueSchema = z.object({ value: z.string() });
export type ParsedValue = z.infer<typeof parsedValueSchema>;

export function parseValue(input: RawValueDto): ParsedValue {
  return parsedValueSchema.parse(input);
}
```

## Web-mobile feature parity

Any functionality added to the frontend should also be added to the mobile version (and vice versa). The UI/UX may be different; it should fit each platform separately.

## Mobile tab bar

On iOS 26 and later, `apps/mobile`'s tab bar is a Liquid Glass bar floating over the bottom of screens, with content scrolling beneath it (`lib/tabBarInset.ts`). Android and earlier iOS keep the old bar below the screen, so test screen changes on an iOS 26+ simulator too.

## Design documents

Which file owns what, and which wins a clash, is **Which document** in `agents/skills/ux-guidelines/SKILL.md`. The lines below say when to open each file. They use that section's words.

Interaction and accessibility for UI in `apps/`, `sharedweb/`, `shared/` or `agents/desktop`, including judging a UI, is that skill. The root `AGENTS.md` points to it. Capitalisation for every surface is **Capitalisation** in the root `AGENTS.md`.

Redesigning a place in `apps/admin`, writing a new admin page, or changing `apps/admin/src/ui`, its templates, the shell or the admin's tokens → read `apps/admin/DESIGN.md`. That guide is how an admin page is built, and how the admin looks. A fix to a page not yet redesigned (listed in `apps/admin/eslint/legacy-files.txt`) follows that page's existing code.

Designing or restyling a screen in `apps/frontend` → read `apps/frontend/STYLE.md`. That guide is the member app's and the public site's type, colour and buttons. Where the guide and a screen disagree, follow the guide and change the screen.

`apps/mobile` has no style guide. Follow the UX skill. For look it does not settle, match the screen beside yours. Feature parity with the frontend is **Web-mobile feature parity** above.

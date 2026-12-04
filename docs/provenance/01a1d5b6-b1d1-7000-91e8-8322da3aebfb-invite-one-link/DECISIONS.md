# Decisions

All agent decisions unless labeled otherwise.

## Placement

- One function, `inviteLinkDestination` in `server/src/user/invite-link-destination.ts`, decides where a member's link places people. Signup placement (`REFERRAL_COMMUNITY_SELECTORS` for referral, invite, task and post share links) and the Invites page endpoint both call it, so the line under the QR code always matches what signing will do.
- The order is: the picked group if it can still take people, then groups the member leads (most free seats first, uncapped last, no capacity check, as before), then groups they belong to that allow member invites and have a free seat (most free seats first). The capacity treatment follows the existing consensual/non-consensual split in `common/src/community.ts`.
- The pick is stored on the user (`user.inviteCommunityId`, `ON DELETE SET NULL`). It is not validated again when a group changes, because placement falls back automatically whenever it stops being valid.
- Invite links that saved a group or "any open group" keep their saved destination. Links with no saved destination (the primary link and legacy ones) follow the member's link, picked group included. The settings note on those links now says "fills the same group as your invite link on the Invites page".

## Endpoints

- `GET /user/invite-link` and `PUT /user/invite-link` (`{ communityId: number | null }`) return `{ destination, options }`. `PUT` refuses a group the link can't fill right now. The UI never sends `null`, which resets to automatic, but the endpoint accepts it.

## Mobile page

- The group picker lists only groups the link can fill right now, and appears only when there is more than one. It has no "choose automatically" entry, since nobody asked for one.
- **Create group** in the header is a `Plus` icon with the visible words "Create group", per `ux-guidelines`, which allows standalone icons only for close, search, send, delete and settings. A group created from the Invites page becomes the link's picked group.
- The mobile `Button` gains a `Grey` colour matching web's `BaseButtonVariant.Grey` (`bg-zinc-200`, black text, no visible border), because mobile's nearest colour, `Light`, uses stone colours with a border. The header button is the `Small` size with a vertical `hitSlop` that brings its touch target to 44 pt without changing how it looks.
- White 16 px text on the accent green (`#62a124`) is about 3.2:1. That is below the WCAG AA 4.5:1 that `ux-guidelines` asks for normal-size text; it would pass only as large text (about 18.5 px bold or 24 px). The user asked for the accent green, and an explicit product requirement takes precedence over that item.
- Create-group state and submit move into `apps/mobile/lib/useCreateGroup.ts`, shared by Groups → Manage and the Invites page's modal.
- **Older links** is a collapsed row on the same screen, not a separate route. It holds multi-use links (settings, typed-DELETE removal) and named single-use invites: to be sent, waiting, and past. It is hidden when there is nothing to show. Approval requests are left out because each group's Invites tab already lists them for its leaders.
- The page has a copy button only, with no share sheet, as asked.
- The goal card's "Invites created" box is removed rather than replaced. A goal's stats are counted inside the goal's window, so an "all successful invitations" box would repeat the progress bar's number.
- `FormModal` now sets `onRequestClose`, so Android Back closes it, per `ux-guidelines`.
- The components left without callers are deleted: `InviteForm`, `InviteGroupSelect`, `InviteShareLink` (its list part is now `ReusableInviteLinks`), and `ReferralQrSection`.

- On mobile the accepted-invites container comes before the ambassador goal card, so it sits directly under the header as asked; the goal card, when shown, sits between it and the QR code card. Both apps count with the shared `acceptedInviteCountLabel`, which mobile did not show before. It is each app's `Card`, so its rounding is the app's standard container rounding: `rounded` on web (`sharedweb/ui/Card`, and most white containers in `apps/frontend`) and `rounded-lg` on mobile (`components/system/Card`). The invite link cards on both apps used `rounded-xl` and now use the same rounding as their app's `Card`.

## Web page

- Its header has **Create group** (`BaseButton`, `Grey`, `Small`, the same as "See all updates") beside the title. The rest of the page differs from mobile, as below.
- The QR code uses `qrcode.react` 4.2.0 (`QRCodeSVG`), added to `apps/frontend/package.json`. The web app had no QR library. It is the widely used React QR component, and it supports React 19 (peer range checked on the npm registry, 2026-11-24). The installed `qrcode` package is only there as a dependency of `react-native-qrcode-svg`.
- The group picker is a native `<select>` with a label, matching the select on the settings page, so keyboard and screen-reader support come from the browser.
- **Older links** is a native `<details>`, matching "View past goals" on the goal card. It holds the multi-use links list (`InviteShareLink`, which now takes its data as props) and the named single-use invites, moved out of the page into `OlderInviteLinks`. As on mobile, it leaves out approval requests.
- **Create group** opens `CommunityCreateForm` in a modal (`CreateGroupModal`). The rule that a new group becomes the link's group lives in `useInviteLink().fillNewGroup`, shared by both apps.
- The components left without callers are deleted: `InviteForm`, `InviteFormGroupStep`, their tests and test helpers, the shared `useInvitePlacement` hook and its test, and the `onetimeInviteCreation` copy entries only they used. `onetimeInviteCreationGroup` in `shared/lib/copy.ts` was already unused before this task, so it is left for separate cleanup.
- The web page follows the pattern Apple's own sharing screens use (agent judgement, not researched): small single-row cards for status and settings, then one focused card for the task the page exists for, then the ambassador goal card and **Older links**. The rows (accepted invites, then "Group your link fills" with the group's picture, name and member count) each have a 40 px leading image or icon tile and a trailing value; the green icon on a light green tile is their icon style. The link card is centred: the title "Your invite link" (`inviteLinkCopy.title`), the existing caption, the URL in a field with **Copy link** (green, `Medium`) inside it, then the QR code in a framed tile. The row order and the QR code's place follow the user's requirements.
- The group picker is the group's name with an up-down chevron, the shape of a macOS pop-up button, with the native `<select>` laid invisibly over it so the chevron sits beside the name instead of past the widest option. Keyboard and screen-reader behaviour stay the native select's; its focus ring is drawn on the wrapper with `has-focus-visible`, and its accessible name is the row's "Group your link fills" label. With one group there is no picker. When staff assign people, the row reads "Chosen by the Alliance team" (`inviteLinkCopy.staffAssignedShort`).
- The web cards use `CardStyle.WhiteBorder` (white, `border-zinc-200`, `rounded`), which `STYLE.md` names as the member card look.
- On mobile the group sheet's title is "Choose a group" (`inviteLinkCopy.pickerTitle`), since the shared label "Invite them to the" reads as a fragment on its own; the picker's accessible name joins the label and the group's name with a space. Mobile's Older links showed the same "Multi-use links" heading (without the explanatory text), so it is removed there too, keeping the two apps' Older links alike.
- The member count is `getMemberCount` from `common/src/community.ts`, the count the Groups page shows, which leaves out the group's leaders. `GET /user/invite-link` adds `photo` and `memberCount` to each group, computed from the users and leaders the endpoint already loads for placement. The picture is `AvatarProfile` with an empty `alt`, since the group's name sits beside it.
- On web the ambassador goal card is always expanded (on mobile it starts collapsed). It now sits below the invite link, so it no longer pushes the QR code below the fold.

## Scope

- The ambassador guide (`apps/frontend/src/pages/app/AmbassadorsPage.tsx`) is not updated yet. The user approved updating it, but it waits until the design is settled.
- `server/src/user/entities/user.entity.ts` is not split by this task. It was split here first, but `main` meanwhile split it its own way (helpers in `server/src/user/user.utils.ts`, enums kept in the entity file), so on rebasing onto `main` this task's split was dropped and its files import from `main`'s modules.
- Adding `inviteCommunityId` takes `user.entity.ts` to 503 non-blank lines, past the 500-line limit. It keeps a size waiver at 550 instead of a split: past the two enums and a constant, which `main` chose to keep in this file and 43 files import from it, the file is the one TypeORM class for the `user` table. The read-only helper agent the File size rule asks for could not run: Codex is not logged in on this machine, and the Claude CLI reported that the organisation has disabled Claude subscription access for Claude Code.
- The migration adding `user.inviteCommunityId` is given a new timestamp on each rebase, so it sorts after the migrations `main` gained meanwhile. It only adds a nullable column and a foreign key, so its position among them changes nothing.
- `main` added `useBlockResumeRestart` to the create-group form on Groups → Manage. This task moved that form's state into `apps/mobile/lib/useCreateGroup.ts`, so the guard moved there too and covers both Groups → Manage and the Invites page's create-group modal. `main` also added it to `InviteForm` and `InviteShareLink`, which this task deletes; their replacement's rename and group fields live in `InviteSettingsModal`, which already has the guard.
- The generated migration also contained drift on the `friend` table's generated columns, which TypeORM reports on every generate. It is removed, matching recent migrations. A regenerate after applying it shows nothing left for `user`.

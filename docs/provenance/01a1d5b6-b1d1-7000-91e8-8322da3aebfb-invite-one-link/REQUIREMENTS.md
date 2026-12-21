---
user: chonboncode
task: Simplify the Invites page around one permanent invite link per member, on the mobile app and then the web app.
---

# Requirements

## One link per member

- Every member has one permanent invite link that never changes. It is their existing personal referral link (`/?ref=<referralCode>`). (User-originated; choosing the referral link is agent-proposed, user-approved.)
- The Invites page has no tabs. It clearly shows the member's QR code for that link, with a copy-link button directly underneath. (User-originated.)
- Signups through the link are credited to the member who shared it. (User-originated.)

## Where people who join through the link are placed

Applies to signups through a member's personal link, through their invite links that name no group, and through their task or post share links. (User-originated rule; extending it to share links is agent-proposed, user-approved.)

- The link fills a group the member leads. If they lead none, it fills the group they are a member of. (User-originated.)
- A member who is not a leader of the group places people into it only when the group allows member invites and has a free seat. Otherwise staff assign the new member. No leader approval step. (Agent-proposed, user-approved.)
- When the member belongs to more than one eligible group, the group is chosen automatically: a group they lead first, then the group with the most open seats. A group picker under the QR code lets them override it; the choice is saved on their account and does not change the link. The picker appears only when there is more than one group to choose from. (Agent-proposed, user-approved.)
- When the picked group stops being valid (they left it, it filled up, or it stopped allowing member invites), placement falls back to the automatic choice. (Agent-proposed, user-approved.)
- Invite links that already name a group or "any open group" keep their saved destination. (Agent-proposed, user-approved.)

## The page

- Below the QR code and copy button: one line saying where people will join ("People who join through your link join <group>"), the group picker when needed, and a collapsed "Older links" entry. (Agent-proposed, user-approved.)
- Named single-use invites and labeled multi-use links are no longer created from the Invites page. Links already sent keep working, and the "Older links" entry lets the member view and delete them. (Agent-proposed, user-approved.)
- Leaders approve members' invite requests from each group's own Invites tab, not from the Invites page. (Agent-proposed, user-approved.)
- A "Create group" button sits in the top-right of the page header, on mobile and web. (User-originated.)
- On mobile, the number of accepted invites sits in its own white container directly under the page header and above the QR code card, with a green icon on a light green icon background. Containers on the page share one corner rounding. (User-originated.)
- The web Invites page is designed the way Apple would design a page with these components and this purpose, staying within the Alliance design system (`apps/frontend/STYLE.md`). This replaces the earlier web layouts: the counter under the header, and the two-column card with the group on the left and copy button, QR code and URL on the right. (User-originated.)
- On the web Invites page, from the top: the accepted-invites count in its own container, the "Group your link fills" selector in its own container, then the invite link container. The two small containers are not joined into one list. On desktop they sit side by side in one row, the group selector on the left taking two-thirds of the width and the accepted-invites count on the right taking one-third (user-originated); stacked, the count stays on top. (Side by side: user-originated; starting it at the 1024px `lg` breakpoint, below which a long group name is cut off, is agent judgement.) The "accepted invites" label uses the same text style as the invite link card's "Share this QR code or link…" caption. Inside the invite link container, the QR code sits under the link and copy bar. (User-originated.)
- The "Multi-use links" heading and its explanatory text are removed from Older links. (User-originated; removing the heading on mobile too is agent-proposed, for parity.)
- The label above the group the link fills reads "Invite them to the", so it reads as one phrase with the group's name ("Invite them to the Boston chapter"). (User-originated.)
- The copy-link button uses the accent green. The "Create group" button uses the secondary grey button style, the same as the web Tasks page's "See all updates" button. (User-originated.)
- The ambassador invitation goal card shows successful invitations, not invites created. (User-originated.)
- Wording elsewhere that describes the old placement rule ("fills whichever group you lead") is updated to match. (Agent-proposed, user-approved.)
- The ambassador guide is updated to describe the new flow. (User-originated.)
- The web Invites page gets the same changes as mobile, including the button styling, so the design can be compared on desktop. (User-originated.)
- Creating a group has the same UX and functionality on mobile and web. On mobile the create-group sheet has a "Create group" title with a close button, leaves the page visible behind it so it reads as a popup rather than a new screen, and takes a group photo, as web's create-group modal does. (User-originated.)
- The create-group popup's Cancel and Create buttons are always visible, never scrolled out of view, on mobile and on web. (User-originated.)
- The mobile Invites page follows web's stacked order: the accepted-invites count, then the group selector in its own container, then the QR code and copy button. The group selector is not nested in the QR code container. This replaces the earlier line saying where people will join and the picker under the QR code. (User-originated; matching web's row style and moving the ambassador goal card below the QR code, as on web, are agent judgement.)
- The accepted-invites label reads "Accepted invites" for everyone, ambassadors included. The group selector's up/down icon sits to the right of the group name, and a long group name stays on one line, ending in "…", never wrapping. (User-originated, after trying the icon on the left; applying these to web and mobile alike is agent judgement, for parity.)

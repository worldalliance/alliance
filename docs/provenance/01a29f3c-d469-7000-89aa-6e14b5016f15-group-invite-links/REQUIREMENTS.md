---
user: chonboncode
task: Give every inviter one permanent, reusable invite link per group, and bring the group page's Invites tab onto it, on web and mobile.
---

# Requirements

- Every change here can be rolled back: the release before it must work on the data this one leaves behind. (user-originated)
- No change here may stop members inviting people or make it more confusing. Inviting should get simpler: one kind of invite link and no flow for getting one. (user-originated)

Supersedes, in `01a1d5b6-b1d1-7000-91e8-8322da3aebfb-invite-one-link`: one permanent link per member, the group picker leaving the link unchanged with its choice saved on the account, the fallback to another group when the picked one stops being valid, and the picker appearing only when there is more than one group.

## Links

- Every invite link is multi-use, reusable, and tied to a single group and a single inviter for good. Changing the group in the Invites page's selector changes the link and QR code shown; choosing the same group again shows the same link again. (user-originated)
- The selector offers only the member's groups, with no "No group" option. (user-originated, replacing an earlier request for one, so nothing puts inviting at risk)
- Personal links people have already shared (`/?ref=<referralCode>`, naming no group) keep working, locked to the group they point to on the day of the switch. The selector never moves them again. (agent-proposed, user-approved)
- A member who starts leading a group later has their personal link locked to the first group they lead. (agent-proposed, user-approved)
- When a link's group can't take the person, because it was deleted, the inviter no longer leads it, or the inviter is only a member and it is full or closed to member invites, staff place the person. The link never sends anyone to a different group. A leader's own link ignores the group's size limit. (agent-proposed, user-approved)

## Numbers

- An ambassador's accepted invites include people who joined through their links. The admin page drops "Created", since links are no longer created one by one. (agent-proposed, user-approved)

## The web Invites page on desktop

Supersedes the centred invite link card, with its QR code under the link, in `01a1d5b6-b1d1-7000-91e8-8322da3aebfb-invite-one-link`.

- The page is compact, not all centre-aligned, in line with the design system and laid out the way Apple would lay out the same contents on desktop. (user-originated)
- The invite link card has its title, caption and link on the left and its QR code on the right. (agent-proposed, user-approved)
- The accepted-invites number sits on top of "Accepted invites", in a container the same size as before. (user-originated)
- Mobile stays as it is. (user-originated; keeping phone-width web as it was too is agent judgement)

## The group page's Invites tab

- On desktop it uses the Invites page's invite link card. (user-originated, replacing a design of its own; the leaders' "Invite a current member" button in a row at the foot of that card is agent judgement)
- While the group chat is open beside the page, the QR code is dropped. (user-originated)

- Opening Invites shows the viewer's own link and QR code for that group. (user-originated)
- The single-use, by-name invite form is removed. (agent-proposed, user-approved)
- Web keeps a small "Invite a current member" button for leaders, since the link is for new signups. (agent-proposed, user-approved)
- Pending invites and requests show to leaders only when there are some. (agent-proposed, user-approved)
- Every member of a group can invite people to it, so every member sees the tab, not only leaders. Members who don't lead the group see only their own link, not the leaders' lists. (user-originated; members not seeing the leaders' lists is agent-proposed, user-approved)

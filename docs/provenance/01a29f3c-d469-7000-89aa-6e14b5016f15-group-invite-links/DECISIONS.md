# Decisions

- **A group link is a `share_url` invite row** with `duplicate = false` and an assignment, minted on first view and unique per inviter and group. The table already stored a group per link and signup already copied it onto the account, so no new table is needed. These rows can't be retargeted or deleted by their owner.
- **The personal link's lock is `user.inviteCommunityId`.** A migration writes the group each member's link fills that day; nothing writes the column afterwards. A personal link with nothing there sends people to staff. Task and post share links keep their automatic choice, starting from that group, because they are not invite links.
- **`PUT /user/invite-link` is removed.** It moved the personal link. An installed app that still calls it gets its existing "Couldn't change the group your link fills." error, rather than a success that did nothing. `GET` keeps its shape, and its `destination` is where the personal link really goes.
- **The selector's choice isn't saved.** It starts on the personal link's group, otherwise the first group the member can fill. With a link per group, a different starting group no longer changes what an earlier link does.
- **A leader's closed setting still holds.** A member of a group that is full or closed to member invites sees a line saying so in place of a link, since that link could never fill the group.
- **Past invites are no longer listed on the group's Invites tab**, matching mobile. The inviter still sees theirs under "Older links".
- **Existing invite links that name no group but were already given one** (`duplicate = false` with an assignment) become ordinary older links, so they don't collide with the new per-group link.

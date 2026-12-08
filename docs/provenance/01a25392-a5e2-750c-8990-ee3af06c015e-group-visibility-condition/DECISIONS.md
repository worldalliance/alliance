# Decisions

The user left the two product questions below to the agent, asking it to carry on while they worked on something else. Both are agent decisions.

- **Pending members are not in the group.** A member that staff assigned before they signed sits in `User.pendingCommunity`, not `Community.users`, and the group's own pages and notifications don't treat them as members. The condition reads `Community.users` only.
- **One condition kind, `inGroup`, with an optional `communityId`.** When it's absent the condition means "any group"; when it's set it means that group. `inGroup: false` negates, as `userHasCity` does. To cover several groups, admins OR conditions in the builder as for every other condition, so one condition names one group at most.
- **Soft-deleted groups don't count.** The context lists only live communities. A condition naming a deleted group is false for everyone, and "any group" ignores deleted ones.
- **The visibility context carries the member's group ids** (`groupIds`), not a yes/no per condition. One fetch answers every `inGroup` condition in a schema, and the client evaluates it like the other account-derived kinds. A member gets only their own ids; an admin previewing as a member gets that member's.
- **Rollout.** A build that doesn't know `inGroup` already blocks any schema containing it (`findUnknownConditionKind`), the path `completedActionCount` took when it was added. So older mobile builds refuse to render such a form instead of rendering it wrong. Reconstructed from existing code.

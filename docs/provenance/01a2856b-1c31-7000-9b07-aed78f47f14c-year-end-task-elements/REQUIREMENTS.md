---
user: chonboncode
task: Build the task form elements the 2026 year-end task ("Review the Alliance's first year in action") needs, as features later tasks can reuse.
---

## Reuse

- Each element is reusable by later tasks, not built only for the year-end task. (user-originated)
- The shareable output card in particular is reusable. Later cards say, in some layout other than the year-end one, "I am part of the Alliance, this is my Nth task, this was the project, here's what I did". (user-originated)
- The completion screen offers one card, on the card's first background, with no choice of background. (user-originated; replaces an earlier requirement to swipe through backgrounds)

## Elements

- The member sees how many of the tasks assigned to them they completed, as completed / assigned. The task showing the numbers never counts itself, so they read the same on its first page and on the card after it is submitted. (user-originated)
- Assigned counts every required task assigned to the member, leaving out optional tasks and tasks for which the member had scheduled an away period. Completed counts the assigned tasks the member completed. (user-originated)
- The member sees project cards for actions staff select in the admin. Each card shows the task headline, the latest update's headline, the member's own contribution when there is one, else the update's description, and the members who participated. Every card is the same height. (user-originated)
- The project cards look and move exactly like the home page's project updates carousel: the same update cards with the next one peeking in, with dots. They are small enough for several to show at once, with a shorter picture, but not so small as the first attempt at that. Part of a further card always shows at the edge, so it's clear there are more. (user-originated)
- The member can press the favorite button on any card they can see, not only the one in front, and pressing it doesn't move the carousel. The cards keep the faces beside the participant count. The favorite button is plain text, no icon. (user-originated)
- On desktop, the update cards carousel has arrows, so the member needn't aim at the dots. (user-originated)
- The member's own contribution stands out, in a grey container with no label. It is an accurate, strong summary of what they did, with the specifics they gave (the city, where they donated and how much, conversations reviewed, tests completed), never a raw or arbitrary answer. Staff write it per card without formulas. (user-originated; replaces showing the task's output view, and a "Your contribution" label)
- A sentence without a specific still says plainly what the member did, never something softer such as "learned about" or "took part in". (user-originated)
- Each update card has a small tag in its corner with the month of the project. (user-originated)
- These elements spell it "favorite". (user-originated)
- The favorite button sits inside each card, below the participant count, the full width of the card. The favorite card's only marking is a green outline, even in width all the way round. (user-originated; replaces an earlier requirement for the button beside the participant count)
- Where a card shows the update's description, the description fills the card's spare height and ends in an ellipsis only where that space runs out. (user-originated)
- Showing contributions and the favorite button are options staff turn on per question in the admin, so the project cards can be used without them. (user-originated)
- The member can mark one project as their favorite, and the favorite appears on the shareable card. (user-originated)
- The member can write a message that is posted to their groups' chats, choosing which of their groups it goes to, one or several. (user-originated; replaces posting to one group)
- The member has a shareable, colourful card. Shared as a link, the link's preview image is the card, following Spotify Wrapped. (user-originated)

## Shareable card

- The card's "took action alongside" number counts distinct members who completed any of the same actions as the member, leaving out onboarding actions. It is specific to the member, not a general figure. (user-originated)
- The faces shown beside that number are members who have a profile picture, preferring members of the member's own group where possible. (user-originated)
- The card is square, both as the shared link's preview image and as shown in the app. (user-originated)
- A shared link always shows the card it was copied with. (user-originated)
- Anyone with the link can open it. The link is an invite link to the member's group, placing the people it brings in by the same rules as the links on the invites page. (user-originated)
- The card's text is set in TT Neoris. (user-originated)
- The card is an exact match for the reference image the user attached: a tinted photo background, the serif wordmark, the member's photo in a rounded square, their name, "N tasks completed with" and the faces beside "N people around the world" with the joining words muted, "My favorite project" with a rule, a white project card with the project's picture, bold task name with the update headline beneath it, and the call to action with a rule and an arrow. (user-originated)
- The card, the words saying what to do with it, and the copy link button all show on the completion screen without scrolling, above the next task. The card shrinks to fit. The member's answers can sit below the fold. (user-originated; replaces an earlier requirement for a carousel of backgrounds)
- Beside the card, the screen says what to do: copy the link, send it to friends, and that they will see this card and can join. After a copy it says the link is copied and to paste it into a message or post. (user-originated)
- The card shows three small faces beside "N people around the world", and the favorite project's picture, the one its update card shows. When the picture can't load, its empty container shows in its place. The project's name is the largest text in the project card, since "My favorite project" introduces it. The update headline is smaller and at most two lines, cut short with an ellipsis. (user-originated; replaces a one-line name above a bold update headline)
- The card's button copies its link rather than opening a share sheet. Copying changes nothing on screen but the button, which shows the link was copied as the invites page's copy button does, and keeps showing it. (user-originated)
- The card is built mobile-first and ships on mobile on day one, following how Spotify builds Wrapped. (user-originated)

## Revisiting a task

- A member who revisits a completed task ("View task") and steps through it again reaches the "Task complete" screen after the last step, instead of the flow closing, so they can see their card again. (user-originated)

## Building it in admin

- Staff build the whole task in the admin form builder. The add-element picker offers "Update cards" (a single-choice question with the cards display, "Show what the member did" and the favorite button already on) and "Group chat message" (a long-text question already posting to the group chat). (user-originated)
- The element is called "update cards" everywhere staff see it. (user-originated)
- The task picker for an update card lists only tasks that have an update. (user-originated)
- On an update card, the three faces overlap closely enough that "N members participated" fits on one line. (user-originated)

## Groups

- Where a member belongs to more than one group, the faces on the card and the invite link use whichever of the member's groups was created earliest. (agent-proposed, user-approved)

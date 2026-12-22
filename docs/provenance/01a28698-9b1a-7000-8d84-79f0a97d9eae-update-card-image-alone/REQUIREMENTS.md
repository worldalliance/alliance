---
user: chonboncode
task: Show only the card image on an update's card when an admin uploads one; otherwise build the card from the images in the update. Admins can pick one image for the card even when the update has several.
---

# Requirements

- The update card image an admin sets in the admin update editor stays optional. (user-originated)
- When an update has a card image, its card on web and mobile shows that one image alone, even when the update holds several images. (user-originated)
- When an update has no card image, its card shows the images included in the update. (user-originated)

This supersedes the photo-list requirement in `01a1f44f-786e-7000-825e-995af647ada7-home-updates-carousel`, under which a card's photos were the card image followed by the update's other images.

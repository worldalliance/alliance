# Experiments

## Reaching the card

2026-12-10, `@base-ui/react` 1.3.0, Chrome driven by Playwright against the local frontend. On an action page, five links that wrapped onto two lines were hovered on each line, and the pointer was then moved straight up onto the card, quickly and slowly (about 20 px a second).

| Version                         | Card overlaps the hovered line horizontally | Card still open after a slow move from the first line | From the second line |
| ------------------------------- | ------------------------------------------- | ----------------------------------------------------- | -------------------- |
| Anchored to the whole link      | 2 of 10                                     | 0 of 5                                                | 1 of 5               |
| Anchored to the line            | 10 of 10                                    | 5 of 5                                                | 0 of 5               |
| Anchored to the line, gap filled | 10 of 10                                    | 5 of 5                                                | 5 of 5               |

Base UI's `safePolygon` keeps a card open while the pointer is in the space between the card and the trigger's `getBoundingClientRect()`, which for a wrapped link starts at its first line.

The last row filled the gap on all four sides of the card. Filling only the side facing the link was measured the same day on the fixture described below: after a slow move from each of two lines, with the card above and then flipped below, for an external and an action link, the card was still open in 8 of 8.

## Crossing between lines

2026-12-10, `@base-ui/react` 1.3.0, Chrome driven by Playwright at about 60 moves a second, on a standalone page rendering the real `ExternalLinkPreview` and `ActionLink`, each wrapped onto two touching lines. The pointer stopped on the second line. Counts are runs where the card then sat at that line, over 100, 300 and 800 px a second and both link types.

| Version                      | Crossed with the card open | Crossed during the open delay |
| ---------------------------- | -------------------------- | ----------------------------- |
| Line chosen when it opens    | 0 of 60                    | 0 of 60                       |
| Line follows the pointer     | 60 of 60                   | 60 of 60                      |

## Scrolling under a still pointer

2026-12-10, `@base-ui/react` 1.3.0, Chrome driven by Playwright, on a standalone page rendering the real `ExternalLinkPreview` and `ActionLink`, each wrapped onto two lines 24 px apart. With the card open on the first line, the page scrolled 24 px, putting the second line under the pointer, which did not move.

| Version                                    | Card after the scroll                                                    |
| ------------------------------------------ | ------------------------------------------------------------------------ |
| Line picked only on mouse events           | Stayed on the first line until the pointer next moved, for both link types |
| Line picked again on scroll as well        | On the second line, for both link types                                  |

## Resizing under a still pointer

2026-12-10, `@base-ui/react` 1.3.0, Chrome driven by Playwright, on a standalone page rendering the real `ExternalLinkPreview` and `ActionLink`, each wrapped onto two lines 23 px apart. With the card open on the first line, the window narrowed from 1000 to 880 px, which moved the text up by one line and put the second line under the pointer, which did not move.

| Version                                 | Card after the resize                       |
| --------------------------------------- | ------------------------------------------- |
| Line picked again on scroll only        | Stayed on the first line, for both link types |
| Line picked again on scroll and resize  | On the second line, for both link types     |

# Homepage column gap

## Measurement

Question: at which viewport widths does homepage main-column content meet the sidebar, and does moving `px-4` outside `max-w-3xl` restore a gap there without changing the others?

Method: Chrome via Playwright (`channel: "chrome"`, repo `playwright` 1.59.1) loaded `http://localhost:5173/login` so the running frontend's Tailwind CSS applied (Tailwind 4.2.2, root `font-size: 15px`). A probe copied the homepage column: nav `sm:w-[clamp(14rem,18vw,17rem)]`, main offset by `--nav-width`, a 380px sidebar, and a full-width card inside `max-w-3xl mx-auto`. Gap is the card's right edge to the sidebar's left edge. Checked 2026-12-01.

Before, with `px-4 xl:px-0` on the max-width box:

| Viewport | Gap |
| --- | --- |
| 1150–1279px | 15px |
| 1280–1340px | 0px |
| 1360px | 8px |
| 1400px | 24px |
| 1500px | 73px |
| 1600px | 123px |
| 1800px | 223px |

`xl` is a media query of 80rem, which uses the 16px initial font size, so it starts at 1280px. `max-w-3xl` is 48rem of the 15px root font, 720px. The main column stays under 720px until the viewport is about 1360px, because the nav and the 380px sidebar still take the rest. That is the band with no gap.

After, with `px-4` on a full-width wrapper around the max-width box: 15px from 1150px through 1360px, then 24px, 73px, 123px, and 223px at 1400px, 1500px, 1600px, and 1800px. Widths that already had a centering gap are unchanged. 1360px moves from 8px to 15px, the same inset as the widths below `xl`.

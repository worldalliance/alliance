# Decisions

- **The row starts at the safe-area inset and is 50px tall.** Every page's hamburger sits in `SimplePageTitle`'s row, which starts below the safe-area inset and is 50px tall (`p-2` around the `text-2xl` title), centring the icon 25px down; `ProfileHeader`'s comes within a pixel. The menu used a fixed 48px top padding instead of the inset, so on a notched iPhone it sat at a different height than the hamburger. Measured on react-native-web at 390px wide: hamburger, QR code and X all centre 25px from the top.
- **QR code stays left, level with the logotype; X stays right.** Only the vertical position was asked for, so each keeps its side.
- **No X on the permanent sidebar** (width of 1024px or more). `closeDrawer` does nothing there, so the button was dead; the QR code alone lines up with the page title.
- **The X gets the accessible name "Close menu"**, which it lacked.
- **Logotype letter spacing is web's exact 0.02em** (`tracking-[0.02em]`), replacing the `tracking-wide` (0.025em) approximation of task `01a25732-d483-7000-8e92-0d7ae03ea79d-mobile-menu-logotype`. Measured on react-native-web against the web app's sidebar: same face (Libre Caslon Text Bold), case, colour (black) and spacing ratio, and text width divided by font size agrees to 0.03%.
- **Size stays `text-xl`, the same class as web's sidebar logotype.** That is 21px in the mobile type scale and 18.75px on web; mobile sets all its text about 12% larger (menu items 19px against 16.875px), so the logotype keeps the same size relative to the menu around it.

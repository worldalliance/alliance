# Decisions

Continues `01a2856b-1c31-7000-9b07-aed78f47f14c-year-end-task-elements`, whose limits on typed words in contribution sentences it supersedes.

- **Quote what doesn't read.** Typed answers were left out when long, on several lines, or worded as "I" or "we". A new detail form, `quote`, writes them in the sentence when they fit and in quotation marks when they don't. `words` still leaves them out, for a place in the middle of a sentence. It now drops lead-ins such as "I will donate to", which the sentence already says.
- **Bags count as a weight.** Members asked for a weight also answer in bags. A bare number stays out, since its unit is unknown.
- **The carousel's stops.** It measures how many slides fit whole and has one dot per stop. Slides one at a time, as on the home page and phones, still stop at every slide.
- **Position kept per tab.** `sessionStorage` on web and memory on mobile, so a new visit starts at the first card.
- **Prepare the share card while the form is filled in.** Stats, faces and pictures don't depend on the answers, so opening the form has the server load them. A failed preparation only makes the card slower.
- **Preview as a JPEG over a background drawn once.** The shared image stays a PNG. `EVIDENCE.md` has the measurements.

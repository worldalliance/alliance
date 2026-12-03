# Decisions

- The web `KoraActionOutput` takes a `shareToggle` prop, set only by the completed task card, because the same component also renders on the completion screen right after the review. Mobile's `KoraActionOutput` renders only on the completed task card, so it shows the checkbox unconditionally, as before `01a23937-…-kora-reaction-copy-and-completion`. Agent decision.
- The `POST /actions/:id/kora-review/share` endpoint loses its `BACKCOMPAT(kora-share-toggle)` marker, since current clients call it again. Agent decision.
- Before ticking anything, the checkbox reflects the value the member's privacy setting gave at completion, as in `01a23937-…-kora-reaction-copy-and-completion`'s decision. Reconstructed from existing code.

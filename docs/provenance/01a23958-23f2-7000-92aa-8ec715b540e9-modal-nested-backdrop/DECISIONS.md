# Decisions

- Cause: Base UI's `Dialog.Backdrop` renders nothing when its dialog is nested in another Base UI dialog, unless given `forceRender`. The Kora review renders inside `FlowPanel`, a non-modal `Dialog` that has no backdrop of its own, so the withdrawal `Modal` inside it lost its dimming. (agent decision, from `@base-ui/react` 1.3.0 `DialogBackdrop.js`: `enabled: forceRender || !nested`)
- The fix lives in the shared `Modal`, so every `Modal` opened inside `FlowPanel` or any other non-`Modal` dialog gets its backdrop back. A `Modal` opened inside another `Modal` keeps Base UI's default and skips its own backdrop, so the page isn't dimmed twice. `Modal` tells the two apart with a context it provides to its own children. (agent decision)

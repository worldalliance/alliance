# Decisions

- **The action runs at once.** On staging an ask with a typed phrase is skipped whole, not reduced to a plain confirm, since the request is to remove the dialogs. Confirms without a phrase are unchanged. (agent interpretation)
- **Deleting a member keeps its dialog.** It also collects the reason the server requires, so staging drops only the typed email field and sends the member's own email, which the server still checks. (agent decision)
- **Local development is unchanged**, since the request names only staging. (agent interpretation)
- **Staging's data is anonymized** by `scripts/sync_prod_to_staging.sh`, so the phrases guard no real members there. (reconstructed from existing code)

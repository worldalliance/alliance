# Decisions

- `graduate` stays valid in the export schema, though the survey no longer offers it. Exports saved before this change hold it, and it can't be mapped to `masters` or `doctorate`. (agent decision)
- The schema's `schemaVersion` changes from `type: "integer"` to `type: "number"`, since 6.1 isn't an integer. (agent decision)
- The server's `currentExport` relabels a stored version 6 export as 6.1 when reading it. Version 6.1 only adds allowed values, so a version 6 export is otherwise valid as it is, and without the relabel every saved review would fail the exact version check and stop loading. It joins the existing `BACKCOMPAT(kora-export-v5)` upgrade, whose removal condition now includes version 6. (agent decision)
- KORA hasn't confirmed it accepts a non-integer `schemaVersion` or the new education values; their spec v6 lists only "Graduate degree". (assumption, unconfirmed)

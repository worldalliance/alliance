# Decisions

- A non-string `email` is passed through the transform unchanged, so `@IsEmail()` rejects it with a 400. Coercing it to a string would accept malformed requests.
- The fix reuses `trim` from `server/src/utils/transforms.ts`, which sign-up's `name` already uses.
- Sign-up and forgot-password carried the same inline transform on `email`, so they get the same fix.

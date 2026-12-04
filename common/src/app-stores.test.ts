import { describe, expect, it } from "bun:test";
import { APP_STORE_URL, GOOGLE_PLAY_URL } from "./app-stores";

// sharedweb/forms/store-badges/*-qr.svg encode these exact URLs. Regenerate
// both files, as app-stores.ts says, before updating these literals.
describe("the store URLs the desktop QR codes encode", () => {
  it("are unchanged", () => {
    expect([APP_STORE_URL, GOOGLE_PLAY_URL]).toEqual([
      "https://apps.apple.com/app/id6760088194",
      "https://play.google.com/store/apps/details?id=com.alliance.alliancemobile",
    ]);
  });
});

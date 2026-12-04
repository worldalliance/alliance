import { APP_STORE_URL, GOOGLE_PLAY_URL } from "@alliance/common/app-stores";
import { linkHints } from "@alliance/shared/lib/copy";
import appStoreQr from "./store-badges/app-store-qr.svg";
import appStoreBadge from "./store-badges/app-store.svg";
import googlePlayQr from "./store-badges/google-play-qr.svg";
import googlePlayBadge from "./store-badges/google-play.png";

// The QR files encode these URLs; common/src/app-stores.ts says how to regenerate them.
const STORES = [
  { name: "App Store", url: APP_STORE_URL, qr: appStoreQr },
  { name: "Google Play", url: GOOGLE_PLAY_URL, qr: googlePlayQr },
] as const;

// Apple's and Google's guidelines require their own unmodified badge artwork,
// App Store first, with Google Play's badge at least as tall as Apple's 40px.
// Google's PNG is a 168-unit badge in a 250-unit-tall image, so at 60px its
// badge is 40px, and the negative margin cancels the ~10px of transparent
// padding above and below it.
/** Badges where the member can tap through to a store, QR codes to scan on a desktop. */
export default function DownloadAppDisplay() {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 pointer-fine:lg:hidden">
        <a href={APP_STORE_URL} target="_blank" rel="noreferrer">
          <img
            src={appStoreBadge}
            alt="Download on the App Store"
            className="h-[40px] w-auto"
          />
          <span className="sr-only"> {linkHints.opensInNewTab}</span>
        </a>
        <a href={GOOGLE_PLAY_URL} target="_blank" rel="noreferrer">
          <img
            src={googlePlayBadge}
            alt="Get it on Google Play"
            className="-my-[10px] h-[60px] w-auto"
          />
          <span className="sr-only"> {linkHints.opensInNewTab}</span>
        </a>
      </div>
      <div className="hidden grid-cols-2 gap-6 pointer-fine:lg:grid">
        {STORES.map(({ name, url, qr }) => (
          <figure key={name} className="flex flex-col items-center gap-3">
            <img
              src={qr}
              alt={`QR code for ${name}`}
              className="aspect-square w-full rounded-md border border-zinc-200"
            />
            <figcaption>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="text-link"
              >
                {name}
                <span className="sr-only"> {linkHints.opensInNewTab}</span>
              </a>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

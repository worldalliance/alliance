export const ANDROID_PACKAGE = "com.alliance.alliancemobile";

// The desktop QR codes in sharedweb/forms/store-badges/*-qr.svg encode
// APP_STORE_URL and GOOGLE_PLAY_URL. Changing either means regenerating its
// file with qrcode 1.5.4: QRCode.toString(url, { type: "svg",
// errorCorrectionLevel: "M", margin: 4 }).
export const APP_STORE_URL = "https://apps.apple.com/app/id6760088194";

export const googlePlayUrl = (packageName: string) =>
  `https://play.google.com/store/apps/details?id=${packageName}`;

export const GOOGLE_PLAY_URL = googlePlayUrl(ANDROID_PACKAGE);

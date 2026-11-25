export const ANDROID_PACKAGE = "com.alliance.alliancemobile";

export const APP_STORE_URL = "https://apps.apple.com/app/id6760088194";

export const googlePlayUrl = (packageName: string) =>
  `https://play.google.com/store/apps/details?id=${packageName}`;

export const GOOGLE_PLAY_URL = googlePlayUrl(ANDROID_PACKAGE);

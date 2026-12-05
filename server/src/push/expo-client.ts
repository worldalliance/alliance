import {
  Expo,
  type ExpoPushMessage,
  type ExpoPushTicket,
} from "expo-server-sdk";
import { env } from "../config/env";
import { deliverySends } from "../utils/notif-delivery";

export const PUSH_DELIVERY_OFF = "push delivery is off here";

/** Never reaches Expo: every push comes back as an error ticket, so it is recorded as undelivered. */
class UndeliveredExpo extends Expo {
  override sendPushNotificationsAsync(
    messages: ExpoPushMessage[],
  ): Promise<ExpoPushTicket[]> {
    return Promise.resolve(
      messages.map(() => ({ status: "error", message: PUSH_DELIVERY_OFF })),
    );
  }
}

export function createExpoClient(): Expo {
  const options = { accessToken: env("EXPO_ACCESS_TOKEN"), useFcmV1: true };
  return deliverySends() ? new Expo(options) : new UndeliveredExpo(options);
}

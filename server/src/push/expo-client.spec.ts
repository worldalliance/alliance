import { createExpoClient, PUSH_DELIVERY_OFF } from "./expo-client";

describe("createExpoClient with delivery off", () => {
  it("answers every push with an error ticket without calling Expo", async () => {
    const fetchSpy = jest.spyOn(globalThis, "fetch");
    try {
      const tickets = await createExpoClient().sendPushNotificationsAsync([
        { to: "ExponentPushToken[a]", body: "one" },
        { to: "ExponentPushToken[b]", body: "two" },
      ]);
      expect(tickets).toEqual([
        { status: "error", message: PUSH_DELIVERY_OFF },
        { status: "error", message: PUSH_DELIVERY_OFF },
      ]);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});

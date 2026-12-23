import { ShareCardPicturesService } from "./share-card-pictures.service";

it("doesn't wait again for a picture that just failed to load", async () => {
  const fetched = jest
    .spyOn(globalThis, "fetch")
    .mockImplementation(async () => new Response(null, { status: 500 }));
  try {
    const pictures = new ShareCardPicturesService();
    const load = () =>
      pictures.load({
        src: "https://example.test/cover.webp",
        size: 360,
        staffUrl: true,
      });
    expect(await load()).toBeNull();
    expect(await load()).toBeNull();
    expect(fetched).toHaveBeenCalledTimes(1);
  } finally {
    fetched.mockRestore();
  }
});

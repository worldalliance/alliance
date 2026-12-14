import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { fireEvent, render, screen } from "@testing-library/react";
import { VideoUploadOptions } from "./VideoUploadOptions";

let answer: () => Response = () => Response.json({});
serveApi(routes({ "GET /video-conversions": () => answer() }));

const manualIsOpen = () => screen.getByText("by hand").closest("details")?.open;
const show = () =>
  render(
    <VideoUploadOptions convert="converts" manual="by hand" />,
    queryWrapper(),
  );

it("offers converting first where it is available", async () => {
  answer = () => Response.json({ available: true, conversions: [] });
  show();
  expect(await screen.findByText("converts")).toBeTruthy();
  expect(manualIsOpen()).toBe(false);
});

it("offers only files made by hand where it isn't", async () => {
  answer = () => Response.json({ available: false, conversions: [] });
  show();
  expect(await screen.findByText(/not available here/)).toBeTruthy();
  expect(screen.queryByText("converts")).toBeNull();
  expect(manualIsOpen()).toBe(true);
});

it("tells a failed check from an unavailable one", async () => {
  answer = () => Response.json({}, { status: 500 });
  show();
  const retry = await screen.findByRole("button", { name: "Try again" });
  expect(screen.queryByText(/not available here/)).toBeNull();
  expect(manualIsOpen()).toBe(true);

  answer = () => Response.json({ available: true, conversions: [] });
  fireEvent.click(retry);
  expect(await screen.findByText("converts")).toBeTruthy();
});

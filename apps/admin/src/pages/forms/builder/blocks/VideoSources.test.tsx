import type { VideoBlock } from "@alliance/common/forms/display-blocks";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { useState } from "react";
import { ToastProvider } from "../../../../ui/ToastProvider";
import { writeBlockFor } from "./perUserContent";
import { VideoSources } from "./VideoSources";

const libraryVideo = (id: number, name: string) => ({
  id,
  key: `videos/${id}${id}`,
  originalFilename: name,
  dateCreated: "2026-12-01T00:00:00Z",
});

let library = [libraryVideo(4, "intro.mp4")];
let finishUpload = () => {};
serveApi(
  routes({
    "GET /videos": () => Response.json({ videos: library }),
    "GET /video-conversions": () =>
      Response.json({ available: false, conversions: [] }),
    "POST /videos/upload": () =>
      new Promise<Response>((resolve) => {
        finishUpload = () => {
          library = [...library, libraryVideo(5, "output.m3u8")];
          resolve(Response.json({ key: "videos/55", id: 5 }));
        };
      }),
  }),
);
beforeEach(() => {
  library = [libraryVideo(4, "intro.mp4")];
});

const empty: VideoBlock = {
  type: "display",
  kind: "video",
  id: "block-1",
  src: "",
};

let current = empty;
function Editor({ activeUserId }: { activeUserId: string | null }) {
  const [block, setBlock] = useState(empty);
  current = block;
  return (
    <VideoSources
      block={block}
      onUpdate={(video) => setBlock((before) => ({ ...before, ...video }))}
      activeUserId={activeUserId}
      targetLabel={(userId) => (userId ? `User ${userId}` : "everyone")}
      updateFor={(userId, update) =>
        writeBlockFor({
          block,
          userId,
          update,
          updateCurrent: undefined,
          onUpdate: (updates) =>
            setBlock((before) => ({ ...before, ...updates })),
        })
      }
    />
  );
}

const show = () => {
  const query = queryWrapper();
  const editor = (activeUserId: string | null) => (
    <ToastProvider>
      <Editor activeUserId={activeUserId} />
    </ToastProvider>
  );
  const { rerender } = render(editor(null), query);
  return (activeUserId: string) => rerender(editor(activeUserId));
};

const chooseFromLibrary = async (name: RegExp) => {
  const picker = screen.getByRole("combobox", {
    name: "Video from the library",
  });
  fireEvent.keyDown(picker, { key: "ArrowDown" });
  fireEvent.input(picker, { target: { value: "" } });
  fireEvent.click(await screen.findByRole("option", { name }));
};

const uploadFiles = () =>
  act(async () => {
    fireEvent.change(screen.getByLabelText("Video files"), {
      target: { files: [new File(["x"], "playlist.m3u8")] },
    });
  });

it("takes a video already in the library", async () => {
  show();
  await chooseFromLibrary(/intro\.mp4/);
  await waitFor(() =>
    expect(current).toMatchObject({ src: "videos/44", videoId: 4 }),
  );
});

it("shows an uploaded video as the library's pick", async () => {
  show();
  await uploadFiles();
  await act(async () => finishUpload());
  expect(current).toMatchObject({ src: "videos/55", videoId: 5 });
  await waitFor(() =>
    expect(
      screen.getByRole<HTMLInputElement>("combobox", {
        name: "Video from the library",
      }).value,
    ).toBe("output.m3u8"),
  );
});

it("keeps a video chosen while an upload ran, and says so", async () => {
  show();
  await uploadFiles();
  await chooseFromLibrary(/intro\.mp4/);
  await act(async () => finishUpload());
  expect(await screen.findByText(/has another video now/)).toBeTruthy();
  expect(current).toMatchObject({ src: "videos/44", videoId: 4 });
});

it("names whose content got a video the screen no longer shows", async () => {
  const showUser = show();
  await uploadFiles();
  showUser("8");
  await act(async () => finishUpload());
  expect(await screen.findByText("Added the video for everyone.")).toBeTruthy();
});

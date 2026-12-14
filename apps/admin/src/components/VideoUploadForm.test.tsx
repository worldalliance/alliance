import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { ToastProvider } from "../ui/ToastProvider";
import { VideoUploadForm } from "./VideoUploadForm";

const conversion = {
  id: 3,
  videoId: null as number | null,
  videoKey: null as string | null,
  status: "processing",
  originalFilename: "clip.mp4",
  failureReason: null as string | null,
  dateCreated: new Date().toISOString(),
};

let started = conversion;
let created: unknown[] = [];
let posted: FormData[] = [];
let storageStatus = 204;
/** What storage does with a file: take it, unless a test holds it. */
let finishStorage: ((load: () => void) => void) | null = null;
let checkStatus = 200;
let start: () => Response | Promise<Response> = () => Response.json(started);

serveApi(
  routes({
    "POST /video-conversions": async ({ request }) => {
      created.push(await request.json());
      return Response.json({
        id: 3,
        url: "http://storage.test",
        fields: { key: "folder/source.mp4" },
      });
    },
    "POST /video-conversions/:id/start": () => start(),
    "GET /video-conversions/:id": () =>
      Response.json(started, { status: checkStatus }),
    "GET /video-conversions": () =>
      Response.json({ available: true, conversions: [] }),
  }),
);

class FakeStorageRequest extends EventTarget {
  upload = new EventTarget();
  status = 0;
  open() {}
  abort() {
    this.dispatchEvent(new Event("abort"));
  }
  send(form: FormData) {
    posted.push(form);
    this.status = storageStatus;
    const load = () => this.dispatchEvent(new Event("load"));
    if (finishStorage) finishStorage(load);
    else queueMicrotask(load);
  }
}

const realXhr = globalThis.XMLHttpRequest;
beforeEach(() => {
  started = conversion;
  created = [];
  posted = [];
  storageStatus = 204;
  finishStorage = null;
  checkStatus = 200;
  start = () => Response.json(started);
  Object.assign(globalThis, { XMLHttpRequest: FakeStorageRequest });
});
afterEach(() => {
  Object.assign(globalThis, { XMLHttpRequest: realXhr });
});

type Props = Partial<Parameters<typeof VideoUploadForm<string>>[0]>;

const show = (props: Props = {}) => {
  const onReady = jest.fn();
  const form = (changes: Props, shown = true) => (
    <ToastProvider>
      {shown && (
        <VideoUploadForm
          submitLabel="Upload video"
          target={() => "7"}
          onReady={onReady}
          {...props}
          {...changes}
        />
      )}
    </ToastProvider>
  );
  const { rerender } = render(form({}), queryWrapper());
  return {
    onReady,
    change: (changes: Props) => rerender(form(changes)),
    close: () => rerender(form({}, false)),
  };
};

const ready = {
  ...conversion,
  status: "ready",
  videoId: 9,
  videoKey: "videos/123",
};

const upload = async () => {
  choose("Video", new File(["x"], "clip.mp4"));
  fireEvent.click(screen.getByLabelText("This video doesn't need captions"));
  await submit();
};

const cancelButton = () =>
  screen.queryByRole("button", { name: "Cancel the upload" });

const unloadIsHeld = () =>
  !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));

const choose = (label: string, file: File) =>
  fireEvent.change(screen.getByLabelText(label), { target: { files: [file] } });

const submit = () =>
  act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Upload video" }));
  });

it("asks for a video and about captions before sending anything", async () => {
  show();
  await submit();
  expect(screen.getByText("Choose an .mp4 or .mov file")).toBeTruthy();
  expect(screen.getByText("Choose one")).toBeTruthy();

  choose("Video", new File(["x"], "clip.mp4"));
  fireEvent.click(screen.getByLabelText("Add a caption file"));
  await submit();
  expect(screen.getByText("Choose an .srt or .vtt file")).toBeTruthy();
  expect(created).toEqual([]);
});

it("sends the file to storage, not the API, and hands over the finished video", async () => {
  started = ready;
  const { onReady } = show();
  choose("Video", new File(["x"], "clip.mp4"));
  fireEvent.click(screen.getByLabelText("Captions are already in the picture"));
  await submit();

  await waitFor(() =>
    expect(onReady).toHaveBeenCalledWith({ id: 9, key: "videos/123" }, "7"),
  );
  expect(onReady).toHaveBeenCalledTimes(1);
  expect(created).toEqual([{ filename: "clip.mp4", captions: "in_picture" }]);
  expect([...posted[0].keys()]).toEqual(["key", "file"]);
});

it("says why a conversion failed and retries it", async () => {
  started = {
    ...conversion,
    status: "failed",
    failureReason: "This file is damaged.",
  };
  const { onReady } = show();
  await upload();
  expect(await screen.findByText("This file is damaged.")).toBeTruthy();

  started = ready;
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await waitFor(() => expect(onReady).toHaveBeenCalledTimes(1));
});

it("says when storage refused the file", async () => {
  storageStatus = 403;
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  show();
  await upload();
  expect(
    await screen.findByText("The upload didn't finish. Try again."),
  ).toBeTruthy();
  log.mockRestore();
});

it("cancels an upload, and offers no cancel once the server has the file", async () => {
  let load = () => {};
  finishStorage = (next) => (load = next);
  let answerStart: (response: Response) => void = () => {};
  start = () => new Promise((resolve) => (answerStart = resolve));
  const { onReady } = show();

  await upload();
  fireEvent.click(await screen.findByRole("button", { name: /Cancel/ }));
  await waitFor(() => expect(cancelButton()).toBeNull());
  expect(screen.queryByText(/didn't finish/)).toBeNull();

  await submit();
  await waitFor(() => expect(posted).toHaveLength(2));
  await act(async () => load());
  expect(await screen.findByText("Checking the file…")).toBeTruthy();
  expect(cancelButton()).toBeNull();

  started = ready;
  await act(async () => answerStart(Response.json(started)));
  await waitFor(() => expect(onReady).toHaveBeenCalledTimes(1));
});

it("keeps the stored file when the conversion can't start yet", async () => {
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  start = () =>
    Response.json({ message: "Already converting" }, { status: 409 });
  started = { ...conversion, status: "uploading" };
  const { onReady } = show({ videoId: 9 });
  await upload();
  expect(await screen.findByText("Already converting")).toBeTruthy();

  started = ready;
  start = () => Response.json(started);
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await waitFor(() => expect(onReady).toHaveBeenCalledTimes(1));
  expect(posted).toHaveLength(1);
  log.mockRestore();
});

it("hands a video over for what it was uploaded for", async () => {
  let load = () => {};
  finishStorage = (next) => (load = next);
  started = ready;
  const { onReady, change } = show();
  await upload();
  await waitFor(() => expect(posted).toHaveLength(1));
  change({ target: () => "8" });
  await act(async () => load());
  await waitFor(() =>
    expect(onReady).toHaveBeenCalledWith({ id: 9, key: "videos/123" }, "7"),
  );
});

it("holds the tab open and reports a failure once the form is closed", async () => {
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  let load = () => {};
  finishStorage = (next) => (load = next);
  storageStatus = 403;
  const { close } = show();
  await upload();
  await waitFor(() => expect(posted).toHaveLength(1));
  close();
  expect(unloadIsHeld()).toBe(true);

  await act(async () => load());
  expect(await screen.findByText(/Couldn't upload “clip\.mp4”/)).toBeTruthy();
  expect(unloadIsHeld()).toBe(false);
  log.mockRestore();
});

it("leaves a failed replacement to the page's notices", async () => {
  started = { ...conversion, status: "failed", failureReason: "Damaged." };
  show({ videoId: 9 });
  await upload();
  await waitFor(() =>
    expect(screen.queryByText("Checking the file…")).toBeNull(),
  );
  expect(screen.queryByText("Damaged.")).toBeNull();
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
});

it("takes no upload while another version converts", () => {
  show({ blockedReason: "A new version is converting." });
  expect(screen.getByText("A new version is converting.")).toBeTruthy();
  expect(
    screen.getByRole<HTMLButtonElement>("button", { name: "Upload video" })
      .disabled,
  ).toBe(true);
});

it("says when a caption file can't be read", async () => {
  show();
  choose("Video", new File(["x"], "clip.mp4"));
  fireEvent.click(screen.getByLabelText("Add a caption file"));
  const unreadable = new File(["x"], "clip.srt");
  unreadable.text = () => Promise.reject(new Error("gone"));
  choose("Caption file", unreadable);
  await submit();
  expect(await screen.findByText(/Couldn't read this file/)).toBeTruthy();
  expect(created).toEqual([]);
});

it("says when it can't check on a conversion, and checks again", async () => {
  checkStatus = 500;
  const { onReady } = show();
  await upload();
  expect(
    await screen.findByText("Couldn't check on the conversion."),
  ).toBeTruthy();

  checkStatus = 200;
  started = ready;
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await waitFor(() => expect(onReady).toHaveBeenCalledTimes(1));
});

it("sends one upload when clicked twice while the caption file is read", async () => {
  show();
  choose("Video", new File(["x"], "clip.mp4"));
  fireEvent.click(screen.getByLabelText("Add a caption file"));
  const captions = new File(["x"], "clip.srt");
  const reads: ((text: string) => void)[] = [];
  captions.text = () => new Promise((resolve) => reads.push(resolve));
  choose("Caption file", captions);
  await submit();
  await submit();
  await act(async () => {
    for (const read of reads) read("1\n00:00:00,000 --> 00:00:01,000\nHi\n");
  });
  await waitFor(() => expect(created).toHaveLength(1));
  expect(posted).toHaveLength(1);
});

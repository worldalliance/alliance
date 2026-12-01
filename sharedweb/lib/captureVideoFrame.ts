import { milliseconds } from "date-fns";

// Videos often fade in from black.
const FRAME_AT_SECONDS = 1;
const TIMEOUT_MS = milliseconds({ seconds: 30 });

function once(video: HTMLVideoElement, event: "loadeddata" | "seeked") {
  return new Promise<void>((resolve) =>
    video.addEventListener(event, () => resolve(), { once: true }),
  );
}

/** A still from near the start of an HLS video, as a jpeg. */
export async function captureVideoFrame(manifestUrl: string): Promise<Blob> {
  const { default: Hls } = await import("hls.js");
  // Natively loaded video from another origin can't be read back off a canvas.
  if (!Hls.isSupported()) {
    throw new Error("This browser can't make a thumbnail from a video");
  }

  const video = document.createElement("video");
  video.muted = true;
  const loadedAt = Date.now();
  const hls = new Hls({
    maxBufferLength: FRAME_AT_SECONDS,
    // Caches still serve a replaced video's old files under the same names.
    xhrSetup: (xhr, url) => {
      const fresh = new URL(url, window.location.href);
      fresh.searchParams.set("loadedAt", String(loadedAt));
      xhr.open("GET", fresh, true);
    },
  });
  const failed = new Promise<never>((_resolve, reject) => {
    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (data.fatal) reject(new Error(`Couldn't load video: ${data.details}`));
    });
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timedOut = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(
      () => reject(new Error("Timed out loading the video")),
      TIMEOUT_MS,
    );
  });

  const capture = async (): Promise<Blob> => {
    const loaded = once(video, "loadeddata");
    hls.loadSource(manifestUrl);
    hls.attachMedia(video);
    await loaded;

    const seeked = once(video, "seeked");
    video.currentTime = Math.min(FRAME_AT_SECONDS, video.duration / 2);
    await seeked;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No canvas to draw the frame on");
    context.drawImage(video, 0, 0);
    return new Promise((resolve, reject) =>
      canvas.toBlob(
        (blob) =>
          blob ? resolve(blob) : reject(new Error("Couldn't encode the frame")),
        "image/jpeg",
        0.9,
      ),
    );
  };

  try {
    return await Promise.race([capture(), failed, timedOut]);
  } finally {
    clearTimeout(timer);
    hls.destroy();
  }
}

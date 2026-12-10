/**
 * Sends a file to S3 as the form the server signed. `fetch` reports no upload
 * progress, hence `XMLHttpRequest`.
 */
export function postFileToStorage(params: {
  url: string;
  fields: Record<string, string>;
  file: File;
  onProgress: (fraction: number) => void;
  signal: AbortSignal;
}): Promise<void> {
  const { url, fields, file, onProgress, signal } = params;
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  // S3 ignores every field after the file.
  form.append("file", file);
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    });
    request.addEventListener("load", () =>
      request.status >= 200 && request.status < 300
        ? resolve()
        : reject(new Error(`Storage answered ${request.status}`)),
    );
    request.addEventListener("error", () =>
      reject(new Error("The upload was interrupted")),
    );
    request.addEventListener("abort", () => reject(signal.reason));
    signal.addEventListener("abort", () => request.abort(), { once: true });
    request.open("POST", url);
    request.send(form);
  });
}

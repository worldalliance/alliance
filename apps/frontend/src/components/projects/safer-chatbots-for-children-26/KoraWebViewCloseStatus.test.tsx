import { KoraWebViewMessage } from "@alliance/common/kora";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";
import {
  registerKoraWebViewFlush,
  useKoraWebViewClose,
} from "../../../lib/koraWebView";
import { REVIEW_COPY } from "./copy";
import { KoraWebViewCloseStatus } from "./KoraWebViewCloseStatus";

afterEach(() => {
  cleanup();
  delete window.ReactNativeWebView;
});

test("offers to retry or close without the answers when the save fails", async () => {
  const sent: string[] = [];
  window.ReactNativeWebView = {
    postMessage: (message) => void sent.push(message),
  };
  const unregister = registerKoraWebViewFlush(() =>
    Promise.reject(new Error("offline")),
  );
  const { result } = renderHook(() => useKoraWebViewClose(true));
  render(<KoraWebViewCloseStatus />);
  await act(async () => result.current?.());
  expect(screen.getByRole("status").textContent).toBe(
    REVIEW_COPY.notSavedBeforeClose,
  );
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: REVIEW_COPY.retrySave }),
  );
  fireEvent.click(screen.getByRole("button", { name: REVIEW_COPY.retrySave }));
  await act(() => new Promise((r) => setTimeout(r, 0)));
  expect(sent).toEqual([KoraWebViewMessage.Ready]);
  fireEvent.click(
    screen.getByRole("button", { name: REVIEW_COPY.closeAnyway }),
  );
  expect(sent).toEqual([KoraWebViewMessage.Ready, KoraWebViewMessage.Close]);
  unregister();
});

test("freezes the page around the status while it saves, leaving the status out", () => {
  window.ReactNativeWebView = { postMessage: () => {} };
  const unregister = registerKoraWebViewFlush(() => new Promise(() => {}));
  const { result } = renderHook(() => useKoraWebViewClose(true));
  const { container } = render(
    <div>
      <KoraWebViewCloseStatus />
      <p>Review</p>
    </div>,
  );
  act(() => result.current?.());
  const status = screen.getByRole("status").parentElement;
  expect(screen.getByText("Review").inert).toBe(true);
  expect(status?.closest("[inert]")).toBeNull();
  expect(container.inert).toBe(false);
  unregister();
});

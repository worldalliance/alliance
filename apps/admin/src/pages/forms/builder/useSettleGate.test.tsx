import { render, screen, waitFor } from "@testing-library/react";
import { expect, it } from "bun:test";
import { useRef } from "react";
import { useSettleGate } from "./useSettleGate";

const NO_CHUNKS = () => [];

function Page({ loading }: { loading: "lazy" | "eager" }) {
  const pane = useRef<HTMLDivElement>(null);
  const settled = useSettleGate({
    pane,
    key: "page",
    ready: true,
    chunks: NO_CHUNKS,
  });
  return (
    <div ref={pane}>
      <img
        alt="Card"
        loading={loading}
        ref={(img) => {
          if (img) Object.defineProperty(img, "complete", { value: false });
        }}
      />
      {settled ? "Settled" : "Waiting"}
    </div>
  );
}

it("settles without a lazy image the browser hasn't loaded", async () => {
  render(<Page loading="lazy" />);
  await screen.findByText("Settled");
});

it("waits for an image that isn't lazy", async () => {
  render(<Page loading="eager" />);
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(screen.queryByText("Settled")).toBeNull();
  screen.getByAltText("Card").dispatchEvent(new Event("load"));
  await waitFor(() => screen.getByText("Settled"));
});

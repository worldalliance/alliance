import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  setSystemTime,
} from "bun:test";
import { LOAD_FAILED_FALLBACK } from "../../ui/templates/States";
import { RetentionPanel } from "./RetentionPanel";

let status = 200;
let requests: URL[] = [];
let cohortSize = 1;

const point = (day: number, rate: number) => ({
  day,
  retainedCount: Math.round(rate * cohortSize),
  rate,
});

serveApi(
  routes({
    "GET /analytics/contract-retention": ({ request }) => {
      requests.push(new URL(request.url));
      if (status !== 200) {
        return Response.json({ message: "Internal server error" }, { status });
      }
      return Response.json({
        startDate: "2026-01-05",
        endDate: "2026-01-11",
        cohortSize,
        points:
          cohortSize === 0 ? [] : [point(0, 1), point(1, 1), point(2, 0.5)],
      });
    },
  }),
);

beforeEach(() => setSystemTime(new Date("2026-06-15T12:00:00Z")));

afterEach(() => {
  setSystemTime();
  status = 200;
  requests = [];
  cohortSize = 1;
});

const view = () =>
  fireEvent.click(screen.getByRole("button", { name: "View cohort" }));

const pick = (start: string, end: string) => {
  fireEvent.change(screen.getByLabelText("Signed from"), {
    target: { value: start },
  });
  fireEvent.change(screen.getByLabelText("Signed to"), {
    target: { value: end },
  });
};

describe("RetentionPanel", () => {
  it("explains the calculation from the header", async () => {
    render(<RetentionPanel />, queryWrapper());

    const about = screen.getByRole("button", { name: "About retention" });
    expect(screen.getAllByText(/because they came back/)).toHaveLength(1);
    await act(async () => {
      about.focus();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(screen.getAllByText(/because they came back/)).toHaveLength(2);
  });

  it("loads the sign range and reads a day from the keyboard", async () => {
    render(<RetentionPanel />, queryWrapper());

    pick("2026-01-05", "2026-01-11");
    view();

    await screen.findByText(/Shown through day 2/);
    expect(screen.getByText("1 member · Jan 5 – Jan 11")).toBeTruthy();
    fireEvent.keyDown(
      screen.getByRole("img", { name: /Unbounded retention/ }),
      {
        key: "ArrowRight",
      },
    );
    expect(screen.getByText("Day 0")).toBeTruthy();
    expect(screen.getByText("100.0%")).toBeTruthy();
    expect(screen.getByText("1 of 1")).toBeTruthy();
    expect(requests.map((url) => url.search)).toEqual([
      "?startDate=2026-01-05&endDate=2026-01-11",
    ]);

    view();
    await waitFor(() => expect(requests).toHaveLength(2));
  });

  it("asks for both dates before requesting", async () => {
    render(<RetentionPanel />, queryWrapper());

    view();

    expect(
      await screen.findByText("Enter a start date and an end date"),
    ).toBeTruthy();
    expect(requests).toEqual([]);
  });

  it("asks for an end date on or after the start", async () => {
    render(<RetentionPanel />, queryWrapper());

    pick("2026-01-11", "2026-01-05");
    view();

    expect(
      await screen.findByText("Choose a start date on or before the end date"),
    ).toBeTruthy();
    expect(requests).toEqual([]);
  });

  it("says when the range has no signers", async () => {
    cohortSize = 0;
    render(<RetentionPanel />, queryWrapper());

    pick("2026-01-05", "2026-01-11");
    view();

    expect(
      await screen.findByText("No members signed in this range"),
    ).toBeTruthy();
  });

  it("says the load failed", async () => {
    status = 500;
    render(<RetentionPanel />, queryWrapper());

    pick("2026-01-05", "2026-01-11");
    view();

    expect(await screen.findByText("Couldn't load retention")).toBeTruthy();
    expect(screen.getByText(LOAD_FAILED_FALLBACK)).toBeTruthy();
  });
});

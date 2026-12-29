import { renderHook, waitFor } from "@testing-library/react";
import { makeAction } from "./testFixtures";
import { queryWrapper } from "./testing/queryWrapper";
import { routes, serveApi } from "./testing/serveApi";
import { useKoraBuiltInIntro } from "./useKoraBuiltInIntro";

let schema: unknown;
let formStatus = 200;
let actionStatus = 200;
let taskFormId: number | null;

serveApi(
  routes({
    "GET /actions/slug/:id": () =>
      Response.json(
        makeAction({ id: 4, taskKind: "kora_review", taskFormId }),
        { status: actionStatus },
      ),
    "GET /tasks/slug/:id": () =>
      Response.json(
        { id: 12, title: "Intro", formSnapshotId: 1, schema },
        { status: formStatus },
      ),
  }),
);

beforeEach(() => {
  schema = { pages: [{ id: "p", fields: [] }], outputViews: [] };
  formStatus = 200;
  actionStatus = 200;
  taskFormId = 12;
});

const page = (field: unknown) => ({
  pages: [{ id: "p", fields: [field] }],
  outputViews: [],
});

const settlesOn = async (builtIn: boolean) => {
  const { result } = renderHook(() => useKoraBuiltInIntro(4), queryWrapper());
  expect(result.current).toBeNull();
  await waitFor(() => expect(result.current).toBe(builtIn));
};

it("opens on the built-in intro without a form, or with one that shows nothing", async () => {
  taskFormId = null;
  await settlesOn(true);
  taskFormId = 12;
  await settlesOn(true);
});

it("opens on the form's intro when it has one", async () => {
  schema = page({ id: "t", type: "display", kind: "text", text: "Welcome" });
  await settlesOn(false);
});

it("settles when this build can't read the form, rather than loading for good", async () => {
  schema = page({ id: "t", type: "display", kind: "from_a_newer_server" });
  await settlesOn(false);
});

it("settles when the form can't load", async () => {
  formStatus = 500;
  await settlesOn(false);
});

it("settles when the action can't load", async () => {
  actionStatus = 500;
  await settlesOn(false);
});

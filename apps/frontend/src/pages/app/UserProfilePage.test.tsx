import type {
  FriendStatusDto,
  PostDto,
  ProfileDto,
  UserCommentDto,
  UserCompletedActionsCountDto,
} from "@alliance/shared/client";
import {
  forumPostStore,
  PostFields,
} from "@alliance/shared/lib/forumPostStore";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { pending, type Pending } from "@alliance/shared/lib/testing/pending";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { userQueryKeys } from "@alliance/shared/lib/user";
import { SiteAppProvider } from "@alliance/sharedweb/ui/SiteAppProvider";
import { ToastProvider } from "@alliance/sharedweb/ui/ToastProvider";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { AuthContext } from "../../lib/AuthContext";
import { testAuthUser } from "../../stories/testData";
import { authValue } from "../../testing/authValue";
import UserProfilePage from "./UserProfilePage";

const GRACE: ProfileDto = {
  id: 2,
  admin: false,
  staff: false,
  ambassador: false,
  profilePicture: null,
  profileDescription: null,
  anonymous: false,
  displayName: "Grace",
  hasActiveContract: true,
  isCommunityLeader: false,
};

const POST: PostDto = {
  id: 7,
  title: "Grace's post",
  authorId: GRACE.id,
  actionId: null,
  author: GRACE,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  visibleAt: null,
  pinned: false,
  deleted: false,
  qaMode: false,
  expertLabel: null,
  expertIds: [],
  authorIds: [],
  notifyForReplies: false,
  showClusterTags: false,
  editableContent: { body: "Hello", attachments: [] },
};

const PARENT_TITLE = "Someone else's post";

const COMMENT: UserCommentDto = {
  id: 9,
  parentObjectType: "post",
  parentObjectId: 3,
  parentTitle: PARENT_TITLE,
  deleted: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  parentId: null,
  pinned: false,
  tagId: null,
  author: GRACE,
  likes: [],
  likesCount: 0,
  editableContent: { body: "Reply", attachments: [] },
};

const empty = () => Response.json([]);

const api = serveApi(
  routes({
    "GET /user/slug/:id": () => Response.json(GRACE),
    "GET /user/myfriendrelationship/:id": () =>
      Response.json({
        status: "none",
        didReceiveRequest: false,
      } satisfies FriendStatusDto),
    "GET /user/listfriends/:id": empty,
    "GET /forum/posts/user/:id": empty,
    "GET /forum/posts/user/:id/comments": empty,
    "GET /actions/userFeed/:id": empty,
    "GET /actions/completed/:id": empty,
    "GET /actions/userCompletedCount/:id": () =>
      Response.json({
        completedCount: 0,
      } satisfies UserCompletedActionsCountDto),
    "POST /user/friends/:targetUserId": () =>
      Response.json({ message: "Already friends" }, { status: 409 }),
  }),
);

const failStatus = () =>
  api.alsoServing({
    "GET /user/myfriendrelationship/:id": () =>
      Response.json({ message: "Internal server error" }, { status: 500 }),
  });

const renderProfile = (profileId = GRACE.id) => {
  const { client, wrapper: QueryWrapper } = queryWrapper();
  render(
    <QueryWrapper>
      <ToastProvider>
        <AuthContext.Provider value={authValue({ user: testAuthUser })}>
          <SiteAppProvider>
            <MemoryRouter initialEntries={[`/user/${profileId}`]}>
              <Routes>
                <Route path="/user/:id" element={<UserProfilePage />} />
              </Routes>
            </MemoryRouter>
          </SiteAppProvider>
        </AuthContext.Provider>
      </ToastProvider>
    </QueryWrapper>,
  );
  return { client };
};

it("strokes the profile header like an activity card", async () => {
  renderProfile();
  const name = await screen.findByRole("heading", { name: "Grace" });
  expect(name.closest(".border-zinc-200")).toBeTruthy();
});

it("tells the user when the server refuses a friend request", async () => {
  renderProfile();
  fireEvent.click(await screen.findByText("Send friend request"));

  await screen.findByText("Couldn't send friend request");
  screen.getByText("Already friends");
});

it("requests the friend status while the profile is still loading", async () => {
  const profiles: Pending<Response>[] = [];
  let statusRequests = 0;
  api.alsoServing({
    "GET /user/slug/:id": () => pending(profiles),
    "GET /user/myfriendrelationship/:id": () => {
      statusRequests++;
      return Response.json({
        status: "none",
        didReceiveRequest: false,
      } satisfies FriendStatusDto);
    },
  });
  renderProfile();
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

  expect(profiles).toHaveLength(1);
  expect(statusRequests).toBe(1);
});

it("keeps an unsaved edit through a failed profile refetch", async () => {
  const me = { ...GRACE, id: testAuthUser.id };
  api.alsoServing({ "GET /user/slug/:id": () => Response.json(me) });
  const { client } = renderProfile(me.id);
  fireEvent.click(await screen.findByText("Edit"));
  fireEvent.change(screen.getByDisplayValue(me.displayName), {
    target: { value: "Draft" },
  });

  const refetchProfile = () =>
    act(() =>
      client.refetchQueries({ queryKey: userQueryKeys.profile(me.id) }),
    );
  api.alsoServing({
    "GET /user/slug/:id": () =>
      Response.json({ message: "Internal server error" }, { status: 500 }),
  });
  await refetchProfile();
  await screen.findByText("Failed to load user profile");

  api.alsoServing({ "GET /user/slug/:id": () => Response.json(me) });
  await refetchProfile();
  await screen.findByDisplayValue("Draft");
});

it("offers a retry when the friend status fails to load", async () => {
  failStatus();
  renderProfile();
  const retry = await screen.findByTitle("Retry loading friend status");
  expect(screen.queryByText("Send friend request")).toBeNull();

  const retries: Pending<Response>[] = [];
  api.alsoServing({
    "GET /user/myfriendrelationship/:id": () => pending(retries),
  });
  fireEvent.click(retry);
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
  expect(
    screen.getByTitle("Retry loading friend status").closest("button")
      ?.disabled,
  ).toBe(true);

  retries[0]?.resolve(
    Response.json({
      status: "none",
      didReceiveRequest: false,
    } satisfies FriendStatusDto),
  );
  await screen.findByText("Send friend request");
  expect(screen.queryByTitle("Retry loading friend status")).toBeNull();
});

it("leaves the count off the friends pill when friends fail to load", async () => {
  api.alsoServing({
    "GET /user/listfriends/:id": () =>
      Response.json({ message: "Internal server error" }, { status: 500 }),
    "GET /user/friends/requests/received": empty,
    "GET /user/friends/requests/sent": empty,
  });
  renderProfile();
  const pillLabel = (await screen.findAllByText("friends"))[0];
  fireEvent.click(pillLabel);

  await screen.findByText("Couldn't load this list.");
  expect(pillLabel.closest("div")?.textContent).not.toMatch(/\d/);
});

it("keeps a loaded friend status without a retry when a refetch fails", async () => {
  const { client } = renderProfile();
  await screen.findByText("Send friend request");

  failStatus();
  await act(() =>
    client.refetchQueries({ queryKey: userQueryKeys.friendStatus(GRACE.id) }),
  );
  // React Query tells the page about the failure on the next tick.
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

  screen.getByText("Send friend request");
  expect(screen.queryByTitle("Retry loading friend status")).toBeNull();
});

it("offers a retry when forum activity fails to load", async () => {
  api.alsoServing({
    "GET /forum/posts/user/:id/comments": () =>
      Response.json({ message: "Internal server error" }, { status: 500 }),
  });
  renderProfile();
  const pillLabel = (await screen.findAllByText("posts"))[0];
  fireEvent.click(pillLabel);

  await screen.findByText("Couldn't load forum activity.");
  expect(screen.queryByText("No forum activity yet")).toBeNull();
  expect(pillLabel.closest("div")?.textContent).not.toMatch(/\d/);

  const retries: Pending<Response>[] = [];
  api.alsoServing({
    "GET /forum/posts/user/:id/comments": () => pending(retries),
  });
  fireEvent.click(screen.getByText("Try again"));
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
  expect(screen.getByText("Try again").closest("button")?.disabled).toBe(true);
  expect(screen.queryByText("No forum activity yet")).toBeNull();

  retries[0]?.resolve(Response.json([]));
  await screen.findByText("No forum activity yet");
  expect(screen.queryByText("Couldn't load forum activity.")).toBeNull();
});

const POSTS_ROUTE = "GET /forum/posts/user/:id";
const COMMENTS_ROUTE = "GET /forum/posts/user/:id/comments";

it.each([
  {
    failing: COMMENTS_ROUTE,
    loaded: POSTS_ROUTE,
    body: [POST],
    shown: POST.title,
  },
  {
    failing: POSTS_ROUTE,
    loaded: COMMENTS_ROUTE,
    body: [COMMENT],
    shown: PARENT_TITLE,
  },
])(
  "keeps loaded activity under the notice and retries only $failing",
  async ({ failing, loaded, body, shown }) => {
    let loadedRequests = 0;
    const serveLoaded = () => {
      loadedRequests++;
      return Response.json(body);
    };
    api.alsoServing({
      [loaded]: serveLoaded,
      [failing]: () =>
        Response.json({ message: "Internal server error" }, { status: 500 }),
    });
    renderProfile();
    const pillLabel = (await screen.findAllByText("posts"))[0];
    expect(pillLabel.closest("div")?.textContent).not.toMatch(/\d/);
    fireEvent.click(pillLabel);

    await screen.findByText("Couldn't load forum activity.");
    screen.getByText(shown);

    const requestsBeforeRetry = loadedRequests;
    const retries: Pending<Response>[] = [];
    api.alsoServing({
      [loaded]: serveLoaded,
      [failing]: () => pending(retries),
    });
    fireEvent.click(screen.getByText("Try again"));
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(retries).toHaveLength(1);
    expect(loadedRequests).toBe(requestsBeforeRetry);
  },
);

it("keeps Try again enabled while only the loaded forum query refetches", async () => {
  api.alsoServing({
    [POSTS_ROUTE]: () => Response.json([POST]),
    [COMMENTS_ROUTE]: () =>
      Response.json({ message: "Internal server error" }, { status: 500 }),
  });
  const { client } = renderProfile();
  fireEvent.click((await screen.findAllByText("posts"))[0]);
  await screen.findByText("Couldn't load forum activity.");

  const refetches: Pending<Response>[] = [];
  api.alsoServing({ [POSTS_ROUTE]: () => pending(refetches) });
  void client.invalidateQueries({
    queryKey: queryKeys.forumPostsByUser(GRACE.id),
  });
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
  expect(refetches).toHaveLength(1);
  expect(screen.getByText("Try again").closest("button")?.disabled).toBe(false);
});

it("shows no comment count on a post card, even one the forum index loaded", async () => {
  api.alsoServing({ [POSTS_ROUTE]: () => Response.json([POST]) });
  const { client } = renderProfile();
  await forumPostStore(client).load({
    carries: [PostFields.Thread],
    signal: new AbortController().signal,
    fetch: async () => [{ ...POST, commentCount: 3 }],
  });
  fireEvent.click((await screen.findAllByText("post"))[0]);

  const title = await screen.findByText(POST.title);
  expect(title.parentElement?.textContent).toBe(POST.title);
});

it("shows how many actions the member completed", async () => {
  api.alsoServing({
    "GET /actions/userCompletedCount/:id": () =>
      Response.json({
        completedCount: 3,
      } satisfies UserCompletedActionsCountDto),
  });
  renderProfile();

  const label = await screen.findByText("actions completed");
  expect(label.closest("div")?.textContent).toMatch(/^3actions/);
});

it.each([
  { anonymous: true, tooltip: true },
  { anonymous: false, tooltip: false },
])(
  "shows the hidden-name tooltip: $tooltip, when anonymous is $anonymous",
  async ({ anonymous, tooltip }) => {
    api.alsoServing({
      "GET /user/slug/:id": () =>
        Response.json({ ...GRACE, anonymous, displayName: "Someone" }),
    });
    renderProfile();

    const heading = await screen.findByRole("heading", { name: "Someone" });
    expect(
      heading.parentElement?.querySelector('[data-slot="tooltip-trigger"]') !==
        null,
    ).toBe(tooltip);
  },
);

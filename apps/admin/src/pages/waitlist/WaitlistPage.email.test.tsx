import { NodeEnv } from "@alliance/common/node-env";
import { setWebRuntimeConfig } from "@alliance/sharedweb/lib/runtimeConfig";
import { deployedWebRuntimeConfig } from "@alliance/sharedweb/lib/testing/runtimeConfig";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { useLocation } from "react-router";
import { notifyRealPeopleText } from "../../lib/notifyRealMembers";
import {
  api,
  emailPreview,
  renderPage,
  serveWaitlistApi,
} from "./WaitlistPage.testHarness";

serveWaitlistApi();

const compose = async (subject: string, body: string) => {
  renderPage();
  fireEvent.click(await screen.findByLabelText("Select Person 1"));
  fireEvent.click(screen.getByLabelText("Select Person 2"));
  fireEvent.click(screen.getByRole("button", { name: "Compose email" }));
  fireEvent.change(screen.getByLabelText("Subject"), {
    target: { value: subject },
  });
  fireEvent.change(screen.getByLabelText("Body"), { target: { value: body } });
};

const previewRequested = (draft: { subject: string; body: string }) =>
  waitFor(() => expect(api.previews.at(-1)).toMatchObject(draft), {
    timeout: 3000,
  });

const composePreviewed = async (subject: string, body: string) => {
  await compose(subject, body);
  await previewRequested({ subject, body });
};

const sendEnabled = (name = "Send email") =>
  waitFor(() =>
    expect(screen.getByRole("button", { name }).hasAttribute("disabled")).toBe(
      false,
    ),
  );

const confirmDialog = () => screen.getByRole("dialog");

const SEND = "Send to 2 recipients";

const confirmTyped = async (name: string) => {
  const phrase = notifyRealPeopleText(2);
  fireEvent.change(await screen.findByPlaceholderText(phrase), {
    target: { value: phrase },
  });
  fireEvent.click(screen.getByRole("button", { name }));
};

it("scrolls an opened composer or metrics into view, focusing the subject", async () => {
  const scrolled: Element[] = [];
  const blocks: unknown[] = [];
  const original = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (
    this: Element,
    options?: boolean | ScrollIntoViewOptions,
  ) {
    scrolled.push(this);
    blocks.push(typeof options === "object" ? options.block : options);
  };
  try {
    renderPage();
    fireEvent.click(await screen.findByLabelText("Select Person 1"));
    fireEvent.click(screen.getByRole("button", { name: "Compose email" }));
    const subject = await screen.findByLabelText("Subject");
    await waitFor(() => expect(document.activeElement).toBe(subject));
    expect(scrolled.at(-1)?.contains(subject)).toBe(true);
    // A composer taller than the list would otherwise show only its end.
    expect(blocks.at(-1)).toBe("start");

    fireEvent.click(screen.getByRole("button", { name: "Metrics" }));
    const metrics = await screen.findByRole("region", { name: "Metrics" });
    await waitFor(() => expect(scrolled.at(-1)?.contains(metrics)).toBe(true));
  } finally {
    Element.prototype.scrollIntoView = original;
  }
});

it("previews the email for the selection and sends it after confirming", async () => {
  api.previewServed = emailPreview({ unsubscribed: 1, selected: 3 });
  await composePreviewed("Hi #{name}", "Welcome");

  expect(
    await screen.findByText(
      "2 of 3 selected would get this email, skipping 1 unsubscribed.",
    ),
  ).toBeTruthy();
  expect(api.previews.at(-1)).toEqual({
    subject: "Hi #{name}",
    body: "Welcome",
    entryIds: [1, 2],
    includeClaimed: false,
  });
  expect(screen.getByTitle("Email preview").getAttribute("srcdoc")).toBe(
    "<p>Welcome</p>",
  );

  fireEvent.click(screen.getByRole("button", { name: "Send email" }));
  expect(
    within(confirmDialog()).getByText(
      /Email “Hi #\{name\}” to 2 recipients now/,
    ),
  ).toBeTruthy();
  expect(
    within(confirmDialog()).getByText(/Skips 1 unsubscribed/),
  ).toBeTruthy();
  expect(
    within(confirmDialog()).getByText(/Mobilized status stays as it is/),
  ).toBeTruthy();
  expect(api.posts).toEqual([]);
  expect(
    screen.getByRole("button", { name: SEND }).hasAttribute("disabled"),
  ).toBe(true);
  await confirmTyped(SEND);

  await waitFor(() =>
    expect(api.posts).toEqual([
      {
        path: "/waitlist/admin/emails",
        body: {
          subject: "Hi #{name}",
          body: "Welcome",
          entryIds: [1, 2],
          includeClaimed: false,
          mobilize: false,
          requestId: expect.stringMatching(/^[0-9a-f-]{36}$/),
        },
      },
    ]),
  );
  expect(
    await screen.findByText(
      "Sending to 2 recipients. Follow it in the Emails tab.",
    ),
  ).toBeTruthy();
  expect(screen.queryByLabelText("Subject")).toBeNull();
  expect(screen.queryByText(/selected$/)).toBeNull();
});

it("sends without a confirmation on staging", async () => {
  setWebRuntimeConfig(deployedWebRuntimeConfig(NodeEnv.Staging));
  api.previewServed = emailPreview({ selected: 2 });
  await composePreviewed("Hi", "Welcome");
  await sendEnabled();

  fireEvent.click(screen.getByRole("button", { name: "Send email" }));

  expect(screen.queryByRole("dialog")).toBeNull();
  await waitFor(() =>
    expect(api.posts).toMatchObject([
      {
        path: "/waitlist/admin/emails",
        body: { subject: "Hi", entryIds: [1, 2], mobilize: false },
      },
    ]),
  );
});

it("sends to the entries selected when the confirmation opened", async () => {
  let release = () => {};
  api.holdIds = new Promise((resolve) => {
    release = resolve;
  });
  renderPage();
  fireEvent.click(await screen.findByLabelText("Select Person 2"));
  fireEvent.click(
    screen.getByRole("button", { name: "Select all 2 matching" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Compose email" }));
  fireEvent.change(screen.getByLabelText("Subject"), {
    target: { value: "Hi" },
  });
  fireEvent.change(screen.getByLabelText("Body"), {
    target: { value: "Welcome" },
  });
  await previewRequested({ subject: "Hi", body: "Welcome" });
  await sendEnabled();
  fireEvent.click(screen.getByRole("button", { name: "Send email" }));
  release();
  expect(await screen.findByText("3 selected")).toBeTruthy();
  await confirmTyped(SEND);

  await waitFor(() =>
    expect(api.posts.at(-1)).toMatchObject({
      path: "/waitlist/admin/emails",
      body: { entryIds: [2] },
    }),
  );
});

it("resends a failed send with its request id, so it can't send twice", async () => {
  api.sendStatus = 502;
  await composePreviewed("Hi", "Welcome");
  await screen.findByText(/would get this email/);
  const confirmSend = async () => {
    await sendEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Send email" }));
    await confirmTyped(SEND);
  };

  await confirmSend();
  expect(await screen.findByText("Couldn't send the email.")).toBeTruthy();
  api.sendStatus = 200;
  await confirmSend();

  await waitFor(() => expect(api.posts).toHaveLength(2));
  const [first, second] = api.posts.map(
    (post) => (post.body as { requestId: string }).requestId,
  );
  expect(second).toBe(first);
});

it("keeps a failed send's request id after another send is opened and cancelled", async () => {
  api.sendStatus = 502;
  await composePreviewed("Hi", "Welcome");
  await screen.findByText(/would get this email/);
  fireEvent.click(screen.getByRole("button", { name: "Send email" }));
  await confirmTyped(SEND);
  expect(await screen.findByText("Couldn't send the email.")).toBeTruthy();

  await sendEnabled("Send email and mark as mobilized");
  fireEvent.click(
    screen.getByRole("button", { name: "Send email and mark as mobilized" }),
  );
  fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
  api.sendStatus = 200;
  fireEvent.click(screen.getByRole("button", { name: "Send email" }));
  await confirmTyped(SEND);

  await waitFor(() => expect(api.posts).toHaveLength(2));
  const [first, second] = api.posts.map(
    (post) => (post.body as { requestId: string }).requestId,
  );
  expect(second).toBe(first);
});

it("waits for a preview of the current draft before sending", async () => {
  await composePreviewed("Hi", "Welcome");
  await screen.findByText(/would get this email/);
  const sendButton = () => screen.getByRole("button", { name: "Send email" });
  expect(sendButton().hasAttribute("disabled")).toBe(false);

  fireEvent.change(screen.getByLabelText("Subject"), {
    target: { value: "Hello" },
  });
  expect(sendButton().hasAttribute("disabled")).toBe(true);
  await previewRequested({ subject: "Hello", body: "Welcome" });
  await sendEnabled();
  fireEvent.click(sendButton());
  expect(
    within(confirmDialog()).getByText(/Email “Hello” to 2 recipients now/),
  ).toBeTruthy();
});

it("waits for a preview of a changed selection before sending", async () => {
  await composePreviewed("Hi", "Welcome");
  await screen.findByText(/would get this email/);
  const sendButton = () => screen.getByRole("button", { name: "Send email" });

  fireEvent.click(screen.getByLabelText("Select Person 2"));
  expect(sendButton().hasAttribute("disabled")).toBe(true);
  await waitFor(() =>
    expect(api.previews.at(-1)).toMatchObject({ entryIds: [1] }),
  );
  await sendEnabled();

  fireEvent.click(screen.getByLabelText("Select Person 1"));
  await new Promise((resolve) => setTimeout(resolve, 500));
  expect(sendButton().hasAttribute("disabled")).toBe(true);
});

it("previews and sends to people who claimed an invite once included", async () => {
  await composePreviewed("Hi", "Welcome");
  await screen.findByText(/would get this email/);
  fireEvent.click(
    screen.getByLabelText("Include people who already claimed an invite"),
  );
  await waitFor(() =>
    expect(api.previews.at(-1)).toMatchObject({ includeClaimed: true }),
  );
  await sendEnabled();
  fireEvent.click(screen.getByRole("button", { name: "Send email" }));
  await confirmTyped(SEND);
  await waitFor(() =>
    expect(api.posts.at(-1)?.body).toMatchObject({ includeClaimed: true }),
  );
});

it("refreshes the repeat-send count after a failed send", async () => {
  api.sendStatus = 502;
  await composePreviewed("Hi", "Welcome");
  await screen.findByText(/would get this email/);
  fireEvent.click(screen.getByRole("button", { name: "Send email" }));
  api.previewServed = emailPreview({ alreadySent: 2 });
  await confirmTyped(SEND);

  expect(
    await screen.findByText(
      "2 recipients already got, or are getting, an email with this subject.",
    ),
  ).toBeTruthy();
  fireEvent.click(
    screen.getByRole("button", { name: "Send email and mark as mobilized" }),
  );
  expect(
    within(confirmDialog()).getByText(/already got, or are getting/),
  ).toBeTruthy();
});

it("keeps sending off while a preview after a failed send fails", async () => {
  api.sendStatus = 502;
  await composePreviewed("Hi", "Welcome");
  await screen.findByText(/would get this email/);
  fireEvent.click(screen.getByRole("button", { name: "Send email" }));
  api.previewStatus = 500;
  await confirmTyped(SEND);

  expect(await screen.findByText("Couldn't preview the email.")).toBeTruthy();
  for (const name of ["Send email", "Send email and mark as mobilized"]) {
    expect(screen.getByRole("button", { name }).hasAttribute("disabled")).toBe(
      true,
    );
  }
});

it("asks before discarding a written draft", async () => {
  await compose("Hi", "Welcome");
  fireEvent.click(screen.getByRole("button", { name: "Discard email" }));
  expect(
    await screen.findByText(/discards this subject and body/),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.getByLabelText("Subject")).toHaveProperty("value", "Hi");

  fireEvent.click(screen.getByRole("button", { name: "Discard email" }));
  fireEvent.click(await screen.findByRole("button", { name: "Discard" }));
  await waitFor(() => expect(screen.queryByLabelText("Subject")).toBeNull());
});

it("keeps the selection on Escape in the composer, closing its dialogs", async () => {
  await compose("Hi", "Welcome");
  const discard = screen.getByRole("button", { name: "Discard email" });
  discard.focus();
  fireEvent.keyDown(discard, { key: "Escape" });
  expect(screen.getByText("Email 2 selected")).toBeTruthy();

  fireEvent.click(await screen.findByRole("button", { name: "Use template" }));
  await screen.findByRole("menu");
  fireEvent.keyDown(document.activeElement ?? document.body, {
    key: "Escape",
  });
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  expect(screen.getByText("Email 2 selected")).toBeTruthy();

  fireEvent.click(discard);
  const question = await screen.findByRole("dialog");
  fireEvent.keyDown(document.activeElement ?? question, { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.getByText("Email 2 selected")).toBeTruthy();
  expect(screen.getByLabelText("Select Person 1")).toHaveProperty(
    "checked",
    true,
  );
});

it("mentions a sample signup link only when the email has one", async () => {
  await composePreviewed("Hi", "Welcome");
  await screen.findByText(/would get this email/);
  expect(screen.queryByText(/sample signup link/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Send test to me" }));
  expect(
    within(confirmDialog()).getByText(
      "Sends this email to your own address, filled in with Person 1's details and a sample unsubscribe link.",
    ),
  ).toBeTruthy();
});

it("warns when mobilizing with an email that has no signup link", async () => {
  await composePreviewed("You're in", "Welcome");
  await screen.findByText(/would get this email/);

  fireEvent.click(
    screen.getByRole("button", { name: "Send email and mark as mobilized" }),
  );
  expect(
    within(confirmDialog()).getByText(/accepts people without inviting them/),
  ).toBeTruthy();
  await confirmTyped("Send and mark mobilized");
  await waitFor(() =>
    expect(api.posts[0]?.body).toMatchObject({ mobilize: true }),
  );
});

it("won't send #{organizationName} to recipients without an organization", async () => {
  api.previewServed = emailPreview({ withoutOrganization: 1 });
  await composePreviewed("From #{organizationName}", "Hi");

  expect(
    await screen.findByText(
      "1 recipient has no organization for #{organizationName}. Change the text or the selection.",
    ),
  ).toBeTruthy();
  expect(
    screen.getByRole("button", { name: "Send email" }).hasAttribute("disabled"),
  ).toBe(true);
  expect(
    screen.getByText("Sending is off until the preview's problem is fixed."),
  ).toBeTruthy();
});

it("lists warnings and says which values a recipient lacks", async () => {
  api.previewServed = emailPreview({
    alreadySent: 1,
    sample: {
      entryId: 1,
      name: "Person 1",
      email: "person1@example.com",
      subject: null,
      html: null,
      missing: ["organizationName"],
    },
  });
  await composePreviewed("Hi", "From #{organizationName}");

  expect(
    await screen.findByText(
      "1 recipient already got, or is getting, an email with this subject.",
    ),
  ).toBeTruthy();
  expect(
    screen.getByText("This recipient has no value for #{organizationName}."),
  ).toBeTruthy();
});

it("flags unknown placeholders without previewing", async () => {
  await compose("Hi #{firstname}", "Welcome");
  expect(
    await screen.findByText("Unknown placeholders: #{firstname}"),
  ).toBeTruthy();
  await new Promise((resolve) => setTimeout(resolve, 500));
  expect(api.previews).toEqual([]);
});

it("inserts a placeholder at the cursor", async () => {
  await compose("Hi", "Join here: ");
  fireEvent.click(screen.getByRole("button", { name: "#{signupLink}" }));
  expect(screen.getByLabelText("Body")).toHaveProperty(
    "value",
    "Join here: #{signupLink}",
  );
});

it("keeps inserting placeholders where the last one went", async () => {
  await compose("Hi", "Hello  there");
  const body = screen.getByLabelText<HTMLTextAreaElement>("Body");
  body.setSelectionRange(6, 6);
  fireEvent.click(screen.getByRole("button", { name: "#{name}" }));
  fireEvent.click(screen.getByRole("button", { name: "#{organizationName}" }));
  expect(body.value).toBe("Hello #{name}#{organizationName} there");
});

it("steps the preview through recipients", async () => {
  await composePreviewed("Hi", "Welcome");
  await screen.findByText("Person 1 <person1@example.com>");
  expect(screen.getByText("1 of 2")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Next recipient" }));
  await waitFor(() =>
    expect(api.previews.at(-1)).toMatchObject({ sampleEntryId: 2 }),
  );
});

it("sends a test to the staff member after confirming", async () => {
  await composePreviewed("Hi", "Welcome");
  await screen.findByText(/would get this email/);
  fireEvent.click(screen.getByRole("button", { name: "Send test to me" }));
  expect(
    within(confirmDialog()).getByText(/filled in with Person 1's details/),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Send test" }));
  await waitFor(() =>
    expect(api.posts).toEqual([
      {
        path: "/waitlist/admin/emails/test",
        body: { subject: "Hi", body: "Welcome", entryId: 1 },
      },
    ]),
  );
  expect(await screen.findByText("Test email sent to you")).toBeTruthy();
});

it("opens the composer with a draft another page passed", async () => {
  renderPage({ draft: { subject: "Again", body: "Same body" } });
  expect(await screen.findByLabelText("Subject")).toHaveProperty(
    "value",
    "Again",
  );
  expect(screen.getByLabelText("Body")).toHaveProperty("value", "Same body");
});

it("clears the passed draft once the composer has it", async () => {
  const StateProbe = () => <p>State: {JSON.stringify(useLocation().state)}</p>;
  renderPage({ draft: { subject: "A", body: "B" } }, <StateProbe />);
  expect(await screen.findByText("State: null")).toBeTruthy();
  expect(screen.getByLabelText("Subject")).toHaveProperty("value", "A");
});

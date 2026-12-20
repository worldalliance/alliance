import { loader } from "./WaitlistFormerPathRedirect";

const follow = (url: string) => loader({ request: new Request(url) });

test("permanently redirects the former address to the page", () => {
  const response = follow(
    "https://thealliance.org/projects/democratic-grantmaking-26",
  );
  expect(response.status).toBe(301);
  expect(response.headers.get("Location")).toBe(
    "/projects/democratic-grantmaking-27",
  );
});

test("keeps every query parameter", () => {
  expect(
    follow(
      "https://thealliance.org/projects/democratic-grantmaking-26?link=flyer&ref=abc&cid=t-1&q=a%26b",
    ).headers.get("Location"),
  ).toBe(
    "/projects/democratic-grantmaking-27?link=flyer&ref=abc&cid=t-1&q=a%26b",
  );
});

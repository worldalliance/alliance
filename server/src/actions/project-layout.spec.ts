import { getsProjectLayout } from "./project-layout";

describe("getsProjectLayout", () => {
  it("gives staff the layout while it is off for members", () => {
    expect(
      getsProjectLayout({ viewer: { admin: true }, forMembers: false }),
    ).toBe(true);
    expect(
      getsProjectLayout({ viewer: { admin: false }, forMembers: false }),
    ).toBe(false);
    expect(getsProjectLayout({ viewer: null, forMembers: false })).toBe(false);
  });

  it("gives everyone the layout once it is on for members", () => {
    expect(
      getsProjectLayout({ viewer: { admin: false }, forMembers: true }),
    ).toBe(true);
    expect(getsProjectLayout({ viewer: null, forMembers: true })).toBe(true);
  });
});

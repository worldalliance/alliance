import { makeUser } from "@alliance/shared/lib/testFixtures";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, mock, spyOn } from "bun:test";
import { ImpersonationBar } from "./ImpersonationBar";
import { useImpersonatedPage } from "./useImpersonation";

declare const happyDOM: { setURL: (url: string) => void };

export const viewing = makeUser({ id: 104, name: "Member Lulu Fernwhistle" });
export const me = { user: viewing, isImpersonation: true };

export const Page = () => {
  const page = useImpersonatedPage(me);
  return page && <ImpersonationBar user={page.member} session={page.session} />;
};

/** Puts the page on staging and records where it goes. Call at file scope: it
 * registers the file's hooks. */
export function stubLocation() {
  const assign = mock((_: string | URL) => {});
  const reload = mock(() => {});

  beforeEach(() => {
    happyDOM.setURL("https://staging.alliance.test/tasks");
    assign.mockClear();
    reload.mockClear();
    spyOn(window.location, "assign").mockImplementation(assign);
    spyOn(window.location, "reload").mockImplementation(reload);
  });

  afterEach(() => {
    cleanup();
    spyOn(window.location, "assign").mockRestore();
    spyOn(window.location, "reload").mockRestore();
    happyDOM.setURL("http://localhost:3000/");
  });

  return { assign, reload };
}

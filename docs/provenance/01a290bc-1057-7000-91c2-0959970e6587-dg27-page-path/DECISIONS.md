# Decisions

- The page's address lives in `WAITLIST_PATH` in `common/src/waitlist.ts`, and the route in `apps/frontend/src/routes.ts` and the FAQ link in `apps/frontend/src/site/docContent.ts` now read it, so the next move is a one-line change. The old address is `WAITLIST_FORMER_PATH` beside it. (agent decision)
- The redirect from the former address is its own loader that appends the request's whole query string, not `redirectKeepingParams`, which keeps only the parameters it is told to. Every parameter a link to the old page carries (`link`, `ref`, the tracking `cid`, anything else) means the same on the new page. (agent decision)
- Email link tagging treats a `?ref=` share link to either address as a share link, so share links already stored in content are still left untagged. (agent decision)
- Stored custom link destinations pointing at the old address are left for the user to edit in the admin panel after the change reaches production; the redirect covers them until then. (agent-proposed; the user had not decided by the end of the task)
- The server and frontend change in one PR. Server-generated -27 links reach members only from a deploy that also ships the -27 route, apart from the short window between the two services' deploys within one production release. (agent decision)

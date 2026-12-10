# Evidence

## Releasing a new session claim

Question: does a claim added to a session token need one release that can carry it before the release that writes it? Researched by a subagent; the sources below were checked 2026-12-09.

- **Vendor recommendation:** Amazon deploys a release that reads the new format and still writes the old one, then a release that writes the new one. It calls the two phases unnecessary where the old version keeps unknown attributes when it rewrites data, and says the guidance doesn't suit every application. [Amazon Builders' Library](https://builder.aws.com/content/3F04j2yRAAMBuPSPs50xwXZqg01/ensuring-rollback-safety-during-deployments)
- **Vendor recommendation:** Rails 6.0 says to leave its new cookie format off while a deploy may still be rolled back. There the older release can't read the new cookies at all. [Rails 6.0 upgrade guide](https://guides.rubyonrails.org/v6.0/upgrading_ruby_on_rails.html)
- **Vendor-published practice:** Google aims for a service "reliable enough, but no more reliable than it needs to be", and treats exposing private data as far worse than a poor experience. It is general, not about tokens. [Google SRE book](https://sre.google/sre-book/embracing-risk/)

No source found says whether a loss that costs only a repeated sign-in justifies the extra release.

## What the previous release does with the claim

Read 2026-12-09 at `dd0e47ee9`, the commit `live-commit.sh production` reported live that day.

- `POST /auth/refresh` passes only the user id and `isImpersonation` on, and `sessionTokenPayload` builds the new tokens from those. The impersonation mark survives and any `impersonator` is lost.
- The access cookie lasts 30 minutes, so a session in use refreshes about that often.
- `scripts/deploy_backend.sh` can put the previous release back after the new one has started, when its health check or its second formula check fails. `docs/deploying.md` describes rolling back by hand.

## In Chrome, a request dropped before its answer's headers arrive sets no cookies

Measured 2026-12-10 in Chrome 158 with Playwright 1.59. A page sent one request whose answer, 800 ms later, set a cookie to `old`, and 200 ms after sending it sent another whose immediate answer set the same cookie to `new`. Over 10 runs each, the cookie ended as `old` every time when the first request was left alone, and as `new` every time when the page aborted it before sending the second. Firefox and Safari were not measured. A request aborted after its headers arrive is a different case: its cookies are already set.

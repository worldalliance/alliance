# Decisions

The implementation design for the requirements in `REQUIREMENTS.md`. The user deferred two choices to the agent: who may switch the tracked branch, and the defaults listed under **Defaults the user didn't object to**.

## Who switches the branch

The user deferred this. Anyone with write access to the repository switches it by running the "Deploy thursday" workflow from `main` with a `branch` input and an optional `reset` input. This needs no repository-admin step, and the workflow file that holds thursday's credentials is always the reviewed copy on `main`. GitHub runs `workflow_dispatch` against a chosen ref ([EVIDENCE.md](EVIDENCE.md) §1).

## Where the tracked branch is stored

The tracked branch lives in SSM, at `/alliance/thursday/deploy/TRACKED_BRANCH`, which thursday's deploy role can both read and write. A repository variable would need a repository admin to change it, and the `GITHUB_TOKEN` can't write variables. The latest GitHub deployment can't serve either, because the deploy guard creates its record before the rollout, so the latest record may be a failed attempt (Codex finding, `.github/actions/deploy-guard/guard.sh`).

## Workflows

`.github/workflows/deploy-thursday.yaml` runs only from `main`, by `workflow_dispatch` with `branch`, `reset` and `from-push` inputs. Its `select` job reads `TRACKED_BRANCH`, resolves the branch's head SHA with `git ls-remote`, and writes the branch when it changes. A `from-push` run for a branch thursday no longer tracks deploys nothing. Then it calls `build-web.yaml` with the typecheck off, and `deploy-environment.yaml` with `environment: thursday`.

`.github/workflows/thursday-push.yaml` hands every push to that workflow with `from-push=true`, through `gh workflow run --ref main`. The push side holds no credentials, and every credentialed job runs workflow code from `main`. The cost is one short run in the Actions list per push to any branch. That workflow runs from the pushed branch's own copy, so a branch cut before it landed on `main` redeploys on push only once it merges `main`.

The workflow-level concurrency group `deploy-thursday` uses `queue: max`, as staging's deploy does, so a queued branch switch isn't dropped for a later push. A run reads `TRACKED_BRANCH` only once it starts. actionlint doesn't know `queue` yet, so `.github/actionlint.yaml` ignores it for this file, as it already does for `deploy.yaml`.

The web builds moved from `deploy-checks.yaml` into `build-web.yaml`, which takes a `commit` and a `typecheck` flag. Thursday builds a commit other than the workflow's own, and copying the 70 lines would leave two definitions of the deployed build. `deploy-checks.yaml`'s `passed` job now needs `builds`. Thursday skips the tests, typecheck and lint, which meets "doesn't wait for tests". A build that fails still stops the run. The smoke checks still run, and they don't post to the deployment Slack channel.

`deploy-environment.yaml` takes `staging`, `production` or `thursday`, and reads the `NODE_ENV` to export from the deployed config. Several of its steps change for thursday:

- It installs the prod → staging sync only on staging. Before this change it installed it on every non-production target, so thursday would have pulled production data.
- It skips source-map upload and the mobile OTA for thursday.
- The backend zip now carries `citesting/src` and `citesting/fixtures` for the reseed.

## Deploy credentials and branch code

Two new CI roles in `terraform/ci-oidc.tf`, all pinned to workflow code on `main`:

- **`thursday-hosts`** trusts the `thursday-hosts` environment on `main`, pinned to `deploy-environment.yaml@refs/heads/main`. `terraform/github.tf` derives that environment's branch rule from it, and `terraform/deploy.tf` gives it Run Command on thursday's instance and the `thursday/` artifact prefix only.
- **`thursday`** trusts `main` pinned to `deploy-thursday.yaml` and `deploy-environment.yaml`. It reads `thursday/ci/BASIC_AUTH` for the smoke checks and reads and writes `TRACKED_BRANCH`. It isn't an environment role, because the smoke-check jobs run for every deployment and can't name thursday's environment. A staging deploy can therefore assume it, which reaches only thursday's login and tracked branch.

Run-on-host still executes the deployed commit's scripts on the host, and the deploy jobs use the deployed commit's local actions. So a branch's code reaches thursday's own deploy credentials, which is accepted, since nothing they reach belongs to staging or production.

`TRACKED_BRANCH` is read and written with the AWS CLI rather than the `aws` action's `parameters`. That action masks every value it reads, and masking a branch name like `main` would blank it out of every log line.

## Config: deployment name apart from NodeEnv

Thursday runs as `NODE_ENV=staging` with a new server key, `DEPLOYMENT=thursday`. The server picks its committed config from `DEPLOYMENT`, and from `NODE_ENV` without it. `inDeployedStore` keeps committed keys such as the URLs and `DB_NAME` out of SSM, so the server had to know which deployment it is. `common/src/deployed-config.ts` gains a `Deployment` enum and a `DeploymentSpec` per deployment: its `nodeEnv`, its `config`, `rds` (whether its database is RDS over TLS) and `teamSecrets` (whether it holds the team's third-party secrets).

`deployedConfigFor(nodeEnv)` keeps its signature for existing callers. The server refuses a `DEPLOYMENT` whose `nodeEnv` differs from `NODE_ENV`. Several other places now read `DEPLOYMENT` too:

- `secrets_run.sh` reads it first, to pick `/alliance/thursday/server/`.
- The frontend's server-side render passes it to `webRuntimeConfigFor`, which now accepts a deployment name.
- `scripts/deployed-config.ts`, `web-runtime-config.ts` and `deployed-db-name.ts` take a deployment name, and `deployed-config.ts` also prints `NODE_ENV`.

A third `NodeEnv` value would touch 22 places that branch on `NodeEnv.Staging`, for a server that should behave like staging.

**Why `rds` and `teamSecrets` exist.** Running as staging otherwise demands an RDS CA certificate and TLS to the database, plus every team secret, Mailgun, Twilio, Expo and Apple's sign-in key among them (`setFor[NodeEnv.Staging]`). That contradicts "nothing leaves thursday" and "PostgreSQL on its host". `ALLIANCE_WITHOUT_TEAM_SECRETS` was rejected because it also switches off stored files. Filling SSM with dummy values was rejected because it would hide which secrets thursday actually lacks.

Thursday's spec has `rds: false`, so the server connects without TLS and `DB_CA_CERT` isn't required. It has `teamSecrets: false`, so the server drops the team-only keys, `NOTIF_TEST_PHONE_NUMBER`, `SMTP_HOST` and the Twilio webhook token from its requirements. `CLOUDFRONT_DOMAIN` and `DB_CA_CERT` left `deployedSet`. They're required where CloudFront is on, as before, and where `rds` is true, so staging and production still require both. `scripts/check-parameter-drift.ts` now expects thursday's paths.

Thursday's config is staging's, with these changes:

- `DOMAIN_NAME`: `thurs.thealliance.org`.
- `ALT_DOMAIN_NAME`: `thurs.worldalliance.org`, since `domainMove()` requires a legacy-domain name.
- `SEND_DEV_NOTIFS`: `false`.
- `USE_CLOUDFRONT`: `false`, with no `CLOUDFRONT_DOMAIN`. Images go through the API.

**PostHog:** thursday reports to staging's PostHog project. This replaces the earlier "PostHog off": `webRuntimeConfigSchema` requires a key on every deployed environment, and staging's server-side PostHog is already off by `NodeEnv`. Thursday's events carry its host, so they can be told apart.

## Infrastructure (Terraform)

`terraform/thursday.tf`, modelled on `terraform/staging.tf`:

- A `t3a.medium` instance (the user's choice over `t3a.small`: the host also runs PostgreSQL, and deploys and reseeds peak in memory) with a 30 GiB gp3 root volume and an EIP, on the latest Amazon Linux 2023 image, read from AWS's public SSM parameter. Staging's AMI, `ami-05572e392e80aee89`, no longer shows in the console's AMI search, so it may be deprecated or deregistered, and provisioning is written for Amazon Linux 2023.
- Its own security group: 80 and 443 open to the world, SSH as staging allows it. It doesn't use the shared `ec2_security_group`, which both RDS security groups admit (Codex finding, `terraform/main.tf:168`, `terraform/staging.tf:57`).
- Its own IAM role and instance profile: read and write `alliance-assets-thursday-*`, read `/alliance/thursday/{server,seed,access}/` in SSM, and the SSM agent permissions `run-on-host` needs. It gets no access to any staging or production bucket or parameter.
- An `alliance-assets-thursday-<suffix>` bucket, private, with versioning off.
- The CI roles described under **Deploy credentials and branch code**.

Applying this needs the user's AWS admin and GitHub admin logins. CI never applies Terraform (`terraform/README.md`).

DNS is managed outside Terraform. A records for `thurs` and `admin.thurs` on both `thealliance.org` and `worldalliance.org` point at the EIP. Let's Encrypt issues two lineages, `thurs.thealliance.org` and `admin.thurs.thealliance.org`, each covering both domains' names, the way staging's do.

## Host provisioning

`deploy/thursday/provision.sh` does the one-time setup, run as `ec2-user` once DNS resolves, and is safe to rerun:

- It installs PostgreSQL 17, nginx, certbot and node through nvm. PostgreSQL listens on localhost only, uses scram passwords, and its `alliance` superuser takes its password from SSM. The seed loader needs a superuser to set `session_replication_role`.
- It maps thursday's four names to `127.0.0.1` in `/etc/hosts`, for the server-side render.
- It issues both certificates through a temporary port-80 vhost. The deploy refuses to render a vhost before its certificate exists, and the vhost that answers the ACME challenge only arrives with that deploy.
- It writes certbot's `options-ssl-nginx.conf` and `ssl-dhparams.pem`, which the vhosts include and `certonly --webroot` doesn't create.

## Database lifecycle

The database is `alliance`, as `DB_NAME` commits. The host reseeds when the deployed branch differs from `~/thursday-seeded-branch` or `reset` is set. Deciding on the host means a run that switched `TRACKED_BRANCH` and then failed still reseeds on the next run. The branch name reaches the host as an uploaded file, because a name can hold shell metacharacters.

**Reseed** (`scripts/thursday_reseed.sh`, before `deploy_backend.sh`):
1. Unzip the new release apart from the running one.
2. Build `alliance_next` with `citesting/src/seed-database.ts`. It migrates the database, loads the seed and shifts the seed's timestamps to now.
3. Set every user's password to `/alliance/thursday/seed/SEED_PASSWORD_HASH`.
4. Stop the backend and rename `alliance` to `alliance_old` and `alliance_next` to `alliance`, as the staging sync swaps by rename.
5. Write the marker. `deploy_backend.sh` then starts the new release.

A failure before the swap leaves the running site and its database alone. `alliance_old` stays until the next reseed.

**Push to the same branch:** `deploy_backend.sh` migrates the current database as usual. A failed migration keeps the old release up, and a `reset` run recovers.

`seed-load-check` guards the seed on `main` only. On another branch, a seed that no longer loads fails the reseed before the swap.

## Delivery off

`SEND_DEV_NOTIFS=false` stops email and SMS (`server/src/utils/notif-delivery.ts`). Expo push sent regardless of it, from several callers without a gate of their own (the message listener, contract reinstatement and the test push). So the gate sits in `PushModule`'s client factory (`server/src/push/expo-client.ts`): where `deliverySends()` is false, the injected client never reaches Expo and answers each push with an error ticket. `sendMessages` then records the push as undelivered.

Gating `sendMessages` itself would break the e2e push suites, which run under `NODE_ENV=test` with delivery off and stub the client's send. Local development now sends push only with `SEND_DEV_NOTIFS` set, like email and SMS. Thursday's SSM path holds no Mailgun, Twilio or Expo credentials either.

## Sign-in

Seed accounts sign in with the shared password, whose bcrypt hash is in SSM. Members are told the password out of band, never in the repository. Kora participants use the existing test-phone path (`server/src/otp/test-phone.ts`), which issues a fixed code without delivery. Google and Apple sign-in are out of scope for thursday, since they need this domain registered as a redirect.

## Access

oauth2-proxy (pinned to v7.15.6 by checksum) signs people in with Google, and nginx's `auth_request` asks it about every request to thursday's frontend, admin and API, through `deploy/thursday/access.conf`. Every HTTPS vhost includes `/etc/nginx/alliance-access/*.conf` at server level, which is empty on staging and production. Basic auth was dropped because browsers kept re-prompting on both subdomains; Google sign-in sets a cookie on `.thurs.thealliance.org`, which both subdomains and the admin's cross-origin API calls carry. nginx turns oauth2-proxy's 401 into a redirect to `/oauth2/start`, so no browser prompt is ever triggered. No vhost sets `error_page` or `proxy_intercept_errors`, so the app's own 401s reach the browser unchanged.

A `map` (`deploy/thursday/access-map.conf`) lets two kinds of request through without signing in, checked in the auth subrequest, where nginx's `$request_method` is the main request's:

- `OPTIONS`, since browsers send CORS preflights without cookies, and admin's API calls are cross-origin.
- Loopback, since the server-side render calls the API on thursday's public name. Provisioning maps that name to `127.0.0.1`.

The deploy (`deploy/thursday/install-oauth2-proxy.sh`) installs oauth2-proxy as a systemd service on `127.0.0.1:4180`, with the client ID, client secret and cookie secret from `/alliance/thursday/access/`. The smoke checks read `thursday/ci/BASIC_AUTH` and write it to `~/.curlrc`; oauth2-proxy accepts that `Authorization: Basic` header against `/alliance/thursday/access/HTPASSWD`, so the checks need no Google account.

`deploy/thursday/put-parameters.sh` writes the seed hash, `HTPASSWD` and `BASIC_AUTH` from one prompted password, hashed with the server's bcryptjs (`$2b$`, which oauth2-proxy accepts), so the seeded accounts and the smoke checks share it. It asks for the OAuth client's ID and secret, generates the other secrets at random without printing them, and keeps any parameter that already exists.

The `X-Robots-Tag: noindex` header was dropped. nginx drops a server-level `add_header` in every location that sets its own, so the header would have been unreliable, and the sign-in already keeps crawlers out ([EVIDENCE.md](EVIDENCE.md) §4).

## Synthetic Kora project

The seed gains one Kora project with synthetic transcripts, enough to activate it and run the participant flow end to end. It's regenerated with `citesting/scripts/reseed.sh`, so `seed-load-check` keeps guarding it. Every name, email and phone number in it is synthetic, using `example.com` and test-phone numbers, because the repository is public. The seed has no Kora transcripts today, and activation requires them (`server/src/kora/kora-project.service.ts:39`).

## PR order

1. This PR: the Expo gate, the `Deployment` config, the thursday workflows, the `build-web.yaml` extraction, the `deploy-environment.yaml` and `run-on-host` changes, Terraform, provisioning, the reseed and the docs. Then the setup in `docs/deploying.md` **Thursday**.
2. The synthetic Kora project in the seed. Until it lands, testers create a Kora project in thursday's admin, and the next reseed loses it.

## Defaults the user didn't object to

An own host was the user's answer. The rest were agent-proposed and shown to the user without objection: basic auth (since replaced by Google sign-in at the user's choice), skipping tests, typecheck and lint while keeping the build and smoke checks, `NODE_ENV=staging` with its own config, and the `thurs.worldalliance.org` alt name. They're agent decisions, not requirements.

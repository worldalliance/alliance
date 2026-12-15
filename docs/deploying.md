# Deploying

Every push to `main` deploys to staging through `.github/workflows/deploy.yaml`: the checks and builds, then the deploy and smoke checks under the staging lock.

## Production

```bash
git push origin main:production
```

Every push to `production` deploys its commit, whether a push of `main`, a cherry-pick or revert committed on `production`, or a force-push.

When the commit's newest staging run is fully green, meaning its checks and builds, its backend, frontend and admin deploys, and its smoke checks all passed, re-runs included, the production run doesn't re-run the checks. It deploys that run's frontend and admin builds, which staging keeps for 90 days, and its summary names the staging run and the artifacts.

Otherwise the production run checks and builds the commit itself, then deploys it if every check passed; its summary says why. That covers a commit with no staging run, such as one made on `production`, one whose staging run failed or whose builds expired, and one whose staging run is still going, which it doesn't wait for. Reusing staging's builds takes about 3 minutes, building about 9. A failed production run alerts the deployment Slack channel either way.

A production deploy stops when the commit's `dirty.txt` has content, which freezes releases until the manual work it lists is done. When a newer push moves `production` before a run's deploy starts, that run skips its deploy and the newer one deploys.

- **Hotfix:** land the fix on `main` and push `main` to `production` (`git push origin main:production`). If `main` holds unreleased work, cherry-pick the fix onto `production` and push that. `production` then holds a commit `main` lacks, so once `main` has the fix too, the next push needs `git push --force origin main:production`.
- **Rollback:** revert the bad commit on `production` and push, or force-push `production` to the commit that was live before; the `production-live` environment's deployments list it. A push deploys through its commit's own `deploy.yaml`, so an older commit deploys the way it did then. Migrations don't roll back, so the commit's code must also work with the migrations production has already run. A commit that re-checks stored formulas on deploy refuses to start, and keeps the running release, when a formula saved since uses something it lacks; the deploy log names each one. Edit or delete those formulas in admin first, or revert only the commit that broke things. A commit that also re-checks the partitions of suites that haven't gone live refuses the same way for a part whose condition uses something it lacks, naming the part and its suite; edit that part on the suite's page first.

## Thursday

`thurs.thealliance.org` (and `thurs.worldalliance.org`) is a pre-release environment for trying a branch out before it reaches staging. It deploys whichever branch it tracks without waiting for tests, runs on fixture data (`citesting/fixtures/seed_dataonly.sql`) instead of production's, sends no email, SMS or push, and only lets in people who sign in with a Google account on `worldalliance.org` or `thealliance.org`, through oauth2-proxy on its host (`deploy/thursday/oauth2-proxy.cfg`). It runs as `NODE_ENV=staging` with `DEPLOYMENT=thursday`, which picks its committed config in `common/src/deployed-config.ts`, on its own host with PostgreSQL on that host, so no branch deployed there can reach staging's or production's data.

To deploy a branch, run **Deploy thursday** from `main`, naming the branch:

```bash
gh workflow run deploy-thursday.yaml --ref main -f branch=<branch>
```

Thursday then tracks that branch, and `thursday-push.yaml` redeploys it on every push. That file runs from the pushed branch's own copy, so a branch cut before it landed on `main` redeploys on push only once it merges `main`; until then, run Deploy thursday again. Switching branches reseeds the database; pushes to the same branch keep its data and run its new migrations. Add `-f reset=true` to reseed without switching, such as when a push's migrations fail on the data the last branch left. A failed reseed leaves the running site and its database as they were. The replaced database stays as `alliance_old` until the next reseed.

Nobody needs a password there: the login page offers **Continue as admin**, which the admin panel's login page has too, and **Log in as a member**, which finds one by name or number. Seed accounts, `member100@example.com` to `member150@example.com`, of which 100 to 102 are admins, can also sign in with the shared seed password, for testing the real login, and Kora participants through the test phone (`server/src/otp/test-phone.ts`). Google and Apple sign-in don't work there. Those are the app's own sign-ins, after the Google one, which covers `thurs` and `admin.thurs` together. The deploy's smoke checks get past it with `/alliance/thursday/ci/BASIC_AUTH`, which oauth2-proxy checks against `/alliance/thursday/access/HTPASSWD`.

While thursday serves `main`, **Thursday demo** (`.github/workflows/thursday-demo.yaml`) keeps it looking lived-in: an agent runs the `demo-action` skill once a day and `demo-engagement` four times a day against it, as `agents/skills/demo-action/thursday.md` describes. It does nothing while thursday tracks or serves another branch, reports each run in its job summary, and posts failures to Slack. Run it by hand with `gh workflow run thursday-demo.yaml --ref main -f skill=<demo-action|demo-engagement>`; stop it with `gh workflow disable thursday-demo.yaml`.

Every reseed moves the seed's dates up to the day it loads. To move thursday's dates as they stand, demo activity included, by a number of days, forward or (negative) backward, run `scripts/thursday_shift_dates.sh <days>` from your machine. It goes over SSH to a host alias `thursday`, set up like `staging` and `prod` in `docs/backend-secrets.md` with `THURSDAY_INSTANCE_ID`, so it needs the admins' EC2 key. It waits for any running deploy, stops the server, shifts every timestamp and date column in one transaction and restarts it; logins, used-token records, job locks and daily stats keep real time, and dates inside JSON, such as answers to a form's date field, stay put. Shifting back can pass deadlines, and what the server does when it sees that, such as cohort decisions, stays done after shifting forward again. Each shift is logged in `~/thursday-date-shifts.log` on the host.

`scripts/load_thursday_data.sh` replaces your checkout's local database with a copy of thursday's, through the same `thursday` SSH alias, restoring it with `scripts/restore_staging_data.sh`, so the same `LOCAL_PG*` variables set the local login when yours isn't a passwordless `postgres`. Thursday's schema is that of the branch it serves, so check out a branch with the same migrations first. Copying a local database to thursday has no script: a local database loaded from staging holds anonymized production data, which thursday, open to the whole team without passwords, must not.

### Setting it up

Needs an AWS admin login, a GitHub repository admin's `gh` login (for `terraform/github.tf`), and access to both domains' DNS.

1. `terraform apply` in `terraform/`, and set `THURSDAY_INSTANCE_ID` in `.github/ci.env` from its `thursday_instance_id` output.
2. In Google Cloud Console, under APIs & Services → Credentials, create an OAuth client of type Web application with the redirect URI `https://thurs.thealliance.org/oauth2/callback`.
3. Run `deploy/thursday/put-parameters.sh` with an admin `AWS_PROFILE`. It creates the parameters under `/alliance/thursday/`, random secrets included, and asks for that OAuth client's ID and secret and for the shared password every seeded account and the smoke checks use.
4. Point `thurs` and `admin.thurs` on both `thealliance.org` and `worldalliance.org` at the `thursday_server_ip` output.
5. On the host, as `ec2-user`, run `deploy/thursday/provision.sh`. It installs PostgreSQL, nginx and node, and issues the certificates, so DNS must resolve first.
6. Once step 1's `ci.env` change is on `main`, run Deploy thursday with `branch=main`.

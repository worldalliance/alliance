# Evidence

Research by a researcher subagent, checked 2026-12-03. Each finding carries its status per root `AGENTS.md` **Established practice**.

## 1. Deploying a chosen branch

- **Vendor:** a `workflow_dispatch` workflow runs against any branch, picked in the UI, with `gh workflow run --ref`, or through the API. The workflow file must exist on the default branch. [GitHub: manually run a workflow](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)
- **Vendor:** an environment's "Selected branches and tags" rule matches the run's ref by name pattern. `*` doesn't match `/`, so `feature/x` needs `*/*`. Environment secrets and variables reach only jobs that name the environment. [GitHub: deployments and environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)
- **Vendor:** a concurrency group allows one run at a time. The docs use staging deploys as their example. [GitHub: concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)
- No standard or vendor page was found on whether preview environments should skip CI.

## 2. Fixtures instead of production data

- **Formal standard:** NIST SP 800-53 r5 SA-3(2) says to approve, document and control live data in preproduction, and to protect it at the live data's level. The control text was read through a mirror. [Mirror](https://www.myctrl.tools/frameworks/nist-800-53-r5/sa-3-2), [NIST PDF](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-53r5.pdf)
- **Regulator guidance:** the ICO says pseudonymised data is still personal data, and judges anonymisation case by case against a motivated intruder. [ICO](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/anonymisation/how-do-we-ensure-anonymisation-is-effective)
- **Vendor:** Heroku recommends seeding review apps with non-production data through seed scripts, rather than copying production. [Heroku Review Apps](https://devcenter.heroku.com/articles/github-integration-review-apps)

## 3. Resetting the database per branch

- **Vendor:** Rails recommends loading the schema over replaying migrations to build a fresh database. Its reset drops the database, loads the schema and seeds. [Rails migrations guide](https://guides.rubyonrails.org/active_record_migrations.html)
- **Vendor:** Neon gives each Git branch its own database branch and runs migrations at build time. [Neon](https://neon.com/docs/guides/vercel-native-integration-previews)
- **Vendor:** PostgreSQL's `session_replication_role` can be set only by a superuser. The seed loader sets it. [PostgreSQL](https://www.postgresql.org/docs/current/runtime-config-client.html#GUC-SESSION-REPLICATION-ROLE)

## 4. Access and outbound messages

- **Vendor:** Google says to protect private content with a password. `noindex` must be a meta tag or an `X-Robots-Tag` header, not robots.txt. [Google: block indexing](https://developers.google.com/search/docs/advanced/crawling/block-indexing)
- **Vendor:** Vercel protects preview deployments by default, by login, password or trusted IPs. [Vercel deployment protection](https://vercel.com/docs/deployment-protection)
- **Vendor:** Twilio's test credentials send nothing and cost nothing. [Twilio](https://www.twilio.com/docs/iam/test-credentials)
- **Vendor:** AWS recommends limiting which processes can reach instance metadata, with a firewall rule per user. [AWS IMDS](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/instance-metadata-limiting-access.html)

- **Vendor:** oauth2-proxy's nginx integration: `auth_request` to `/oauth2/auth`, `error_page 401` to a sign-in redirect, with `--reverse-proxy` and `--trusted-proxy-ip`. [oauth2-proxy nginx](https://oauth2-proxy.github.io/oauth2-proxy/configuration/integrations/nginx)
- **Vendor:** its options: `cookie_domains`, `whitelist_domains`, `email_domains`, `htpasswd_file` (bcrypt), `display_htpasswd_form`. [oauth2-proxy options](https://oauth2-proxy.github.io/oauth2-proxy/configuration/overview)
- **Source:** oauth2-proxy v7.15.6 loads a session from an `Authorization: Basic` header when `htpasswd_file` is set (`oauthproxy.go`, `buildSessionChain`), accepts `$2b$` and `$2y$` bcrypt (`pkg/authentication/basic/htpasswd.go`). nginx handles the preflight and loopback exemptions itself rather than relying on oauth2-proxy's `skip_auth_preflight` and `trusted_ips`, whose effect on `/oauth2/auth` wasn't checked. nginx's `$request_method` reads `r->main` (`src/http/ngx_http_variables.c`), so it is the main request's in a subrequest.

## Repository findings, 2026-12-03, revision a768b0efd

- Staging's instance role reads SSM `/alliance/staging/db-sync/*`, which holds the production sync's read-only database login (`terraform/secrets.tf:44`, `scripts/sync_prod_to_staging.sh`). It also reads production's asset bucket, apart from `mms-media/*` (`terraform/staging.tf:196`, `terraform/main.tf:453`).
- The shared `ec2_security_group` is admitted by both the production and staging RDS security groups (`terraform/main.tf:168`, `terraform/staging.tf:57`).
- `citesting/fixtures/seed_dataonly.sql` holds email addresses on real government domains (sfgov.org 14, berkeleyca.gov 6, boston.gov 4, and others), counted with `grep -oE` over the file.
- The seed has no Kora transcripts, and Kora activation requires them (`server/src/kora/kora-project.service.ts:39`).
- Expo push sends regardless of `SEND_DEV_NOTIFS` (`server/src/push/push.service.ts:165`).

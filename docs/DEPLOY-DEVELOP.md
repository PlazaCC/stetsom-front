# Develop Environment Setup

The `develop` branch deploys to Vercel and uses the dedicated stetsom-api
develop environment. Production variables and data remain isolated.

Sentry is disabled in develop and all Vercel Previews. Keep
`NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, and
`SENTRY_PROJECT` scoped to Vercel Production only.

## Vercel

Branch-specific variables in **Settings → Environment Variables**:

| Variable | Scope | Value |
|---|---|---|
| `CMS_API_BASE_URL` | Preview and Production | HTTPS URL of the matching API, without a path |
| `ADMIN_SLUG` | Preview and Production | `painel-web` by default. Match the path in the API's `CMS_PUBLIC_URL`. |
| `CMS_BFF_SECRET`, `JWT_ACCESS_SECRET` | Preview and Production | Copy the same private values from the matching API. |
| `USE_MOCK_DATA` | Preview and Production | `0` |
| `STORAGE_PUBLIC_HOSTNAME` | Preview and Production | Hostname of the matching media bucket, for example `<bucket>.s3.<region>.amazonaws.com`. |
| `NEXT_PUBLIC_SITE_URL` | Optional | Public site URL for metadata. The default is `https://stetsom.com.br`. |
| `NEXT_PUBLIC_APP_VERSION` | Optional | Version label in the CMS sidebar. |
| `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` | Optional, Production only | Set up the frontend project through the Sentry integration. |

[Vercel environment variables](https://vercel.com/docs/environment-variables) ·
[S3 hostnames](https://docs.aws.amazon.com/AmazonS3/latest/userguide/VirtualHosting.html) ·
[Sentry integration](https://docs.sentry.io/integrations/deployment/vercel/)

The current site is
[stetsom-develop.vercel.app](https://stetsom-develop.vercel.app). It is
protected by Vercel Authentication.

Keep the CMS route settings aligned across repositories: the frontend's
`ADMIN_SLUG` defaults to `painel-web`, and the develop API's `CMS_PUBLIC_URL`
must end with `/painel-web`. Set `ADMIN_SLUG=painel-web` explicitly in Vercel
Preview/develop and Production, and set the matching public URL in each API
environment. When changing the slug, update both values in the same release.
The API also requires a stable `EMAIL_OUTBOX_ENCRYPTION_KEY` and the same
private `CMS_BFF_SECRET` configured in Vercel. API runtime values and the
setup-code procedure are documented in `stetsom-api/docs/DEPLOY-DEVELOP.md`.

Set `CMS_API_BASE_URL` in the Vercel Preview configuration for `develop` to the
develop API's HTTPS hostname. Provision DNS and TLS on the API host before
enabling CMS traffic.
Enable **Automatically expose System Environment Variables** so the BFF can
identify Vercel and use its verified client IP.
[Vercel system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables)

### Optional staging

For a repository that uses `homolog`, scope the staging API URL, bucket
hostname, and matching secrets to Preview for `homolog`. These values apply
only to that branch and take precedence over matching Preview defaults.
If other branches need working previews, configure suitable Preview defaults
without a branch filter. Keep `main` on Vercel Production.
[Vercel Preview variables](https://vercel.com/docs/environment-variables#preview-environment-variables)

Test CMS login and media before promoting to `main`.
Update the pull request branch filter in `ci.yml`. If the team uses the
fast-forward in `sync-develop.yml`, update its branch filter and push target.

## Pull Request Preview

The release pull request from `develop` to `main` inherits the branch-specific
develop Preview variables. It therefore uses the develop API, never production
data.

## Local Development

For a real local CMS, first prepare MongoDB and Mailpit in `stetsom-api` using
its local setup guide. That guide handles TLS trust before the API starts and
documents first-admin setup. The frontend `pnpm dev` command only starts this
repository's Next.js app.

```bash
git switch develop
git pull origin develop
cp .env.local.example .env.local
pnpm install
pnpm dev
```

Set `CMS_API_BASE_URL` and the matching `JWT_ACCESS_SECRET` to use a real API
locally. Set `USE_MOCK_DATA=1` to use the offline mock handlers. Their responses
must follow the API contract.

Local development defaults to `/painel-web`; no `ADMIN_SLUG` or
`CMS_BFF_SECRET` entry is needed in `.env.local`. The API also supplies local
defaults for `CMS_PUBLIC_URL` and its encrypted email outbox key. If you choose
a custom local slug, set `ADMIN_SLUG` in the frontend and the matching path in
the API's `CMS_PUBLIC_URL`.

## Refresh Mock Data

Run a local API on port 3333, configure mock dump credentials, then execute:

```bash
pnpm mock:dump
```

This regenerates `src/lib/mock/data.json`. Commit it only when the offline
fallback must be synchronized with a contract change.

## Troubleshooting

### Development Site Has No Data

Confirm the branch-specific `CMS_API_BASE_URL`, verify `USE_MOCK_DATA=0`, and
check the develop API directly. The minimal database baseline intentionally has
no products, banners, partners, templates, attributes, or library assets.

### CMS Login Does Not Work

Confirm that `JWT_ACCESS_SECRET` and `CMS_BFF_SECRET` match the values in
`/srv/stetsom-api/.env`. For a new database, generate a one-time setup code on
the API host with
`docker exec -it stetsom-api-develop /nodejs/bin/node node_modules/tsx/dist/cli.mjs src/cli/cms-setup-code.ts`.
The login redirects to the setup screen while the installation is eligible. Open
`https://stetsom-develop.vercel.app/painel-web/setup`, enter the printed code,
and create the first administrator. If no valid code exists yet, generate one
with `docker exec -it stetsom-api-develop /nodejs/bin/node node_modules/tsx/dist/cli.mjs src/cli/cms-setup-code.ts`, then choose **Verificar novamente**. Locally, run
`pnpm cms:setup:code` from the API repository. An existing user, including an inactive account, or
a completed setup keeps the login flow. API/database unavailability also
leaves setup unavailable.

### Local Password Recovery Email

The SMTP health check verifies connection, TLS, and authentication but does not
send a message. Local development uses Mailpit by default. To verify delivery,
use **Esqueci minha senha** for a local active account and inspect Mailpit at
`http://localhost:8025`. To test a different provider locally, set its SMTP
values in the API `.env` and restart the API. Password recovery and test emails
then use that provider. See the API setup guide for Mailpit CA details.

### Staging Password Recovery Email

Hosted staging and production use the same SMTP settings. Both send real email.
Trigger **Esqueci minha senha** for an authorized test account. Check its inbox
for the recovery message. Configure SMTP credentials only on the API host.
See the **SMTP** section in `stetsom-api/docs/DEPLOY.md`.

### Images Fail to Load

Confirm `STORAGE_PUBLIC_HOSTNAME` points to the develop bucket and that uploaded
objects exist. The minimal seed does not create S3 objects.

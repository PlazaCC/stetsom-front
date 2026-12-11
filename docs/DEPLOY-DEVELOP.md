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
| `CMS_API_BASE_URL` | Preview / `develop` | Develop API endpoint |
| `ADMIN_SLUG` | Preview / `develop` | `painel-web` |
| `CMS_BFF_SECRET` | Preview / `develop` | Same private value as the develop API |
| `USE_MOCK_DATA` | Preview / `develop` | `0` |
| `STORAGE_PUBLIC_HOSTNAME` | Preview / `develop` | `stetsom-api-develop.s3.sa-east-1.amazonaws.com` |
| `JWT_ACCESS_SECRET` | Preview / `develop` | Same as the develop API |
| `JWT_REFRESH_SECRET` | Preview / `develop` | Same as the develop API |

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
Enable automatic exposure of Vercel system environment variables so the BFF
can use the client IP verified by Vercel.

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

Set `CMS_API_BASE_URL` and matching JWT secrets to use a real API locally. Set
`USE_MOCK_DATA=1` only when explicitly working offline. The mock provider is a
temporary fallback and must stay contract-compatible.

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

Confirm the frontend JWT secrets exactly match `/srv/stetsom-api/.env.develop`.
For a database with no users, generate a one-time setup code on the API host
with `docker exec -it stetsom-api-develop /nodejs/bin/node node_modules/tsx/dist/cli.mjs src/cli/cms-setup-code.ts`, then create the
login redirects to the setup screen while the installation is eligible. Open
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
values in the API `.env` and restart the API; password-recovery and test emails
then use that provider. For Mailtrap live sending, messages can reach real
inboxes. See the API setup guide for the Mailtrap values and Mailpit CA details.

### Develop Password Recovery Email

The hosted develop API sends test messages to the Mailtrap Email Sandbox.
Trigger **Esqueci minha senha** for an active account and inspect the message in
the configured Mailtrap sandbox; sandbox messages are not delivered to real
inboxes. SMTP credentials are configured only on the API host. See the
[API develop guide](../../stetsom-api/docs/DEPLOY-DEVELOP.md#environment) for
the SMTP settings.

### Images Fail to Load

Confirm `STORAGE_PUBLIC_HOSTNAME` points to the develop bucket and that uploaded
objects exist. The minimal seed does not create S3 objects.

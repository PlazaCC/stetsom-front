# 0004: Mock fixtures and shared dispatch

Status: Accepted

## Context

Local development sometimes happens without access to a running stetsom-api instance. The site still needs to render pages and exercise the admin panel end to end during that time, without diverging from the real API contract.

## Decision

Set `USE_MOCK_DATA=1` in `.env.local` to enable offline mode. Without that
flag, calls use the API. The local API URL defaults to `http://localhost:3333`.

- `src/api/stetsom/orval-server.ts` sends GET requests and
  `src/app/api/bff/[...path]/route.ts` sends GET and HEAD requests to
  `handleMockRequest` in `src/lib/mock/handlers/index.ts`.
- The dispatcher uses registered handlers or looks up fixtures by the path
  segments joined with `--`. Both callers return `MOCK_NOT_FOUND` with status
  404 when the dispatcher has no result.
- `pnpm mock:dump` generates `src/lib/mock/data.json` from an API.
  Fixtures follow the Orval-generated contract in `@/api/stetsom/model`.

Mock writes do not persist. Hosted environments use the real API.

## Consequences

Fixture data has to stay contract-compatible with whatever stetsom-api currently returns, which means `pnpm mock:dump` needs to run again after any API contract change that affects mocked endpoints. Mock-only behavior must not be added, since the goal is an offline mirror of the real API, not a separate code path.

Full scope and dispatch rules: `.agents/rules/mock-api-guidelines.md`.

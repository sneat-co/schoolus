# schoolus — School Portal

The **schoolus** Sneat extension powers **[School Portal](https://school-portal.app)**
(`school-portal.app`) — a multi-tenant school-management platform for educational
organisations, starting with **language, music and tutoring centres**.

School Portal is a **composition product**: `schoolus` owns only the genuinely
school-specific domain (classes, subjects, terms, timetable, attendance, homework,
grades, behaviour, enrolment) and **composes the rest of the Sneat extension graph**
— people/families (`contactus`), schedules (`calendarius`), documents (`documentus`),
assets (`assetus`), events (`eventius`), fees (`debtus`/`taxus`), readings
(`trackus`) — via their published `contract` DI tokens. No ecosystem primitive is
forked.

- **Tenant = a Sneat Space.** Each school is one Space; `<school>.school-portal.app`
  resolves the subdomain to a `spaceID`. Data is per-space at
  `/spaces/{spaceID}/ext/schoolus/...` (Firestore via dalgo).
- **Contract surface:** [`sneat-co/ext-schoolus`](https://github.com/sneat-co/ext-schoolus)
  (public — TypeSpec, Go DTOs, and `@sneat/extension-schoolus-contract`).
- **Specs:** [`backstage/spec/ideas/school-portal.md`](https://github.com/sneat-co/backstage/blob/main/spec/ideas/school-portal.md)
  and the [`school-portal/` feature tree](https://github.com/sneat-co/backstage/tree/main/spec/features/school-portal).

## Layout

```
backend/                 # Go implementation: HTTP, facades, DAL and persistence models
apps/
  schoolus-app/         # the Ionic app (composition root)
  schoolus-app-e2e/     # Playwright e2e
libs/extensions/schoolus/
  runtime/              # @sneat/extension-schoolus — service implementations + providers
  ui/                   # @sneat/extension-schoolus-ui — pages and components
landings/               # static Astro marketing site (school-portal.app) — see docs/HOSTING.md
```

The Go implementation module is
[`github.com/sneat-co/schoolus/backend`](backend/README.md). Sneat-Go is only its
composition root: it registers Schoolus routes and supplies host-level
infrastructure. Schoolus backend must not import Sneat-Go, bot frameworks, or
another extension's concrete implementation; cross-extension collaboration uses
published `ext-<id>/backend` contracts or injected ports.

Its backend CI runs the shared Standard Go workflow with a **42% minimum total
test coverage**. This is a non-decreasing regression baseline: raise it when
coverage increases, and do not lower it to accommodate new code.

## Develop

```sh
pnpm install
pnpm exec nx serve schoolus-app          # dev server
pnpm exec nx build schoolus-app          # production build
pnpm exec nx run-many -t lint test build
```

## Landing site (`landings/`)

Static Astro marketing site for `school-portal.app`, deployed to Cloudflare
(Workers static assets, assets-only: no Worker script) with `_redirects` and the
SPA fallback routing `/` to the landing and everything else to the root-mounted
Angular app. See
[`docs/HOSTING.md`](docs/HOSTING.md). A preview is currently deployed at
`https://schoolus.<account>.workers.dev`; the `school-portal.app` custom-domain
attach is pending a `Zone:DNS:Edit`-scoped token (see HOSTING.md).

```sh
cd landings && pnpm install
pnpm run build:landing                    # landing only
npx wrangler deploy --config wrangler.jsonc
```

Analytics: set `PUBLIC_GA4_MEASUREMENT_ID` (see `landings/.env.example`) at build
time, or commit the id as the default in `landings/src/config/site.ts`. Until one
is set nothing renders — no GA4 tag loads and nothing is recorded.

## Standards

This is a **Sneat extension** — build it against the shared platform standards:

- [Sneat extension standards](https://github.com/sneat-co/sneat-libs/blob/main/docs/extension-standards/README.md)
- [Frontend UX standards](https://github.com/sneat-co/sneat-specs/blob/main/standards/frontend-ux/README.md)
- [Extension library architecture](https://github.com/sneat-co/sneat-libs/blob/main/spec/features/extension-library-architecture/README.md)
  — public contracts are separate from private runtime and UI code.

## Funnel channels

Runtime user-flow hand-offs this product takes part in — how it feeds, and is
fed by, the rest of the Sneat ecosystem. Canonical map (all products, chains
and statuses): [backstage `docs/architecture/funnel-map.md`](https://github.com/sneat-co/backstage/blob/main/docs/architecture/funnel-map.md); [the record format](https://github.com/sneat-co/backstage/blob/main/docs/standards/funnel-channels-format.md).

These are **not** spec dependencies — see this product's backstage Idea doc
(`Related Ideas`) for those. Rows are verbatim excerpts of the canonical map;
edit them there, not here.

### Outbound

| ID | Source | Target | Channel | Trigger | Payload | Acquisition role | Status | Evidence |
|---|---|---|---|---|---|---|---|---|
| FC-school-portal-calendarius-01 | school-portal | calendarius | enrollment-to-family-calendar | Parent enrols a student in a class | Cross-space calendar projection of the timetable | acquires:sneat-app — parent | planned | [ADR 0021 §4](https://github.com/sneat-co/backstage/blob/main/docs/decisions/0021-ecosystem-funnel-doctrine-standalone-products-bridge-to-sneat-app.md) anchor bridge; capability not built |
| FC-school-portal-listus-01 | school-portal | listus | course-prep-checklist | Course publishes a preparation checklist | Checklist as a listus list | acquires:sneat-app — parent | planned | ADR 0021 §4 graduated bridge; no code in `schoolus` or `listus` |
| FC-school-portal-budgetus-01 | school-portal | budgetus | priced-lessons-to-family-budget | School bills a parent for a term | Budget line (recurring fee) | acquires:sneat-app — parent | planned | ADR 0021 §4 graduated bridge; no code |
| FC-school-portal-contactus-01 | school-portal | contactus | teacher-contact-cards | Parent opens a teacher's contact details | contactus contact + linkage edge | acquires:sneat-app — parent | planned | ADR 0021 §4 graduated bridge; no code |
| FC-school-portal-remindius-01 | school-portal | remindius | school-task-to-responsibility | School publishes a form or task with a deadline | Reminder/responsibility (`sourceProduct=school-portal`) | acquires:remindius — parent | planned | ADR 0021 §4 graduated bridge ("reminders"); `school-portal` in the `sourceProduct` enum |

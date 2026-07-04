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
- **Contract surface:** [`sneat-co/schoolus-contract`](https://github.com/sneat-co/schoolus-contract)
  (public — TypeSpec + Go DTOs).
- **Specs:** [`backstage/spec/ideas/school-portal.md`](https://github.com/sneat-co/backstage/blob/main/spec/ideas/school-portal.md)
  and the [`school-portal/` feature tree](https://github.com/sneat-co/backstage/tree/main/spec/features/school-portal).

## Layout

```
apps/
  schoolus-app/         # the Ionic app (composition root)
  schoolus-app-e2e/     # Playwright e2e
libs/extensions/schoolus/
  contract/             # @sneat/extension-schoolus-contract — tokens & the school domain model
  internal/             # @sneat/extension-schoolus-internal  — service impls + provideSchoolusInternal()
  shared/               # @sneat/extension-schoolus-shared    — pages/components
landings/               # static Astro marketing site (school-portal.app) — see docs/HOSTING.md
```

## Develop

```sh
pnpm install
pnpm exec nx serve schoolus-app          # dev server
pnpm exec nx build schoolus-app          # production build
pnpm exec nx run-many -t lint test build
```

## Landing site (`landings/`)

Static Astro marketing site for `school-portal.app`, deployed to Cloudflare
(Workers static assets) with an edge Worker routing reserved public paths to the
landing and everything else to the root-mounted Angular app. See
[`docs/HOSTING.md`](docs/HOSTING.md). A preview is currently deployed at
`https://schoolus.<account>.workers.dev`; the `school-portal.app` custom-domain
attach is pending a `Zone:DNS:Edit`-scoped token (see HOSTING.md).

```sh
cd landings && pnpm install
pnpm run build:landing                    # landing only
npx wrangler deploy --config wrangler.jsonc
```

## Standards

This is a **Sneat extension** — build it against the shared platform standards:

- [Sneat extension standards](https://github.com/sneat-co/sneat-libs/blob/main/docs/extension-standards/README.md)
- [Frontend UX standards](https://github.com/sneat-co/sneat-specs/blob/main/standards/frontend-ux/README.md)
- [Extension library architecture](https://github.com/sneat-co/sneat-libs/blob/main/spec/features/extension-library-architecture/README.md)
  — the contract/shared/internal three-lib convention `schoolus` follows.

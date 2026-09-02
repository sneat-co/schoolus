---
format: https://specscore.md/feature-specification
status: Draft
---

# Feature: school-landing

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-landing?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-landing?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-landing?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-landing?op=request-change) |
**Status:** Draft
**Date:** 2026-09-02
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —

## Summary

Correct `school-portal.app` so it sells the product that exists, and sharpen the
music and language pages for the segments they name. The SEO structure and the
per-segment pages are already there and are keepers; what has to change is every
claim that is not true — messaging, documents, fees, the parent and student portals,
and the `your-school.school-portal.app` subdomain.

## Problem

The landing site currently describes a product School Portal does not have. This is
not a nuance of emphasis; several claims are marked as shipped.

On the apex page, a `ServiceCard` for **"Messaging, documents & fees"** is passed
`status="live"`, which renders a green **"Live now"** pill:

```astro
<ServiceCard
  icon="💬"
  title="Messaging, documents & fees"
  examples="Send announcements, message parents, share documents and track fees — the whole school stays in sync in one place."
  status="live"
  href="/login"
  cta="Start your school portal"
/>
```

There is no messaging, no documents and no fees anywhere in this product — not a
model, not an endpoint, not a screen, and none in the composed extensions this app
depends on. The same page devotes a full section to "A parent portal, student portal
and teacher portal in one", and the music and language pages each repeat it. Per
[Decision 0001](../../../decisions/0001-school-people-are-contacts-not-members.md),
parent and student portals cannot ship on the current read path at all.

Both segment pages also state that every school gets its own portal at
**`your-school.school-portal.app`**. The implemented slug namespace is path-based —
`const4schoolus`' own comment gives the shape as
`school-portal.app/s/st-marys-national-school` — so the promised address does not
exist either.

The cost of leaving this is concentrated at exactly the wrong moment: the first
music-school owner who registers because the page promised fee tracking discovers
within a minute that there is none, and the product has spent its one first
impression. The mechanism to fix it is already in the codebase — `ServiceCard`'s
`status` prop renders "Coming soon" / "On the roadmap" instead — so honesty here costs
a prop value, not a redesign.

## Behavior

### Nothing unbuilt is marked live

#### REQ: no-false-live-claims

No landing surface may present a capability as available when it does not exist.
Specifically, messaging, announcements, documents and fees MUST NOT be marked
`status="live"`, MUST NOT be described in the present tense as things the product
does, and MUST NOT carry a call to action implying they can be used today. Where such
a capability is genuinely intended, it MUST be presented as forthcoming using the
existing `status="soon"` treatment.

#### REQ: no-portal-claims

The parent-portal and student-portal claims MUST be removed from the apex page and
from both segment pages, since neither exists nor can exist on the current read path.
The teacher-facing framing MAY remain, described accurately as what a staff member
can do.

#### REQ: correct-address-claim

The `your-school.school-portal.app` subdomain claim MUST be replaced with the address
shape the product actually implements, or removed until a subdomain is real.

### The segment pages say something only a music or language school would say

#### REQ: segment-specific-copy

The music and language pages MUST be sharpened past interchangeable "school software"
copy, naming what the v1 product actually does for that segment: for a **music
school**, the roster of pupils and teachers, ensembles and groups, and the weekly
lesson grid with one-to-one and group lessons; for a **language school**, levels and
class groups (A1, B1) as named groups, and the weekly timetable across them. Claims
MUST be limited to what
[school-people](../school-people/README.md),
[school-groups](../school-groups/README.md) and
[school-schedule](../school-schedule/README.md) deliver.

### Free is still free

#### REQ: pricing-claim-stays-true

The "free to start" claim MUST be retained only while a Free plan genuinely exists.
It does today: the registration wizard's plan step treats Free as the default state
("Free is simply what you already are") and renders only Free when the paid
storefront is not sellable, so the claim is accurate and MUST NOT be weakened.

## Acceptance Criteria

### AC: no-live-pill-on-unbuilt (verifies REQ:no-false-live-claims)

**Scenario:** only shipped capabilities carry a "Live now" pill
**Given** the apex landing page
**When** its `ServiceCard` usages are inspected
**Then** no card describing messaging, documents, announcements or fees is passed `status="live"`, and any such card renders the "Coming soon" treatment with no call to action into the app.

### AC: portal-claims-removed (verifies REQ:no-portal-claims)

**Scenario:** the site does not promise a parent or student portal
**Given** the apex, music and language pages
**When** their copy is searched for parent-portal and student-portal claims
**Then** none is present in headings, body copy or meta descriptions.

### AC: address-claim-matches-implementation (verifies REQ:correct-address-claim)

**Scenario:** the promised address is one the product serves
**Given** the landing pages
**When** the school-address claim is compared with the implemented slug namespace
**Then** the page states the shape the product actually serves, and no page promises `your-school.school-portal.app` while the implementation is path-based.

### AC: segment-pages-are-specific (verifies REQ:segment-specific-copy)

**Scenario:** the music page reads as written for music schools
**Given** the music and language pages
**When** their feature claims are compared against the v1 Feature set
**Then** each names the segment's own artefacts — ensembles/groups and the weekly lesson grid for music, levels/groups and the timetable for languages — and every claim maps to a shipped v1 capability.

## Architecture & Dependencies

- **Files** — `landings/src/pages/index.astro`,
  `landings/src/pages/music-school-software.astro`,
  `landings/src/pages/language-school-software.astro`,
  `landings/src/pages/tutoring-software.astro`; the mechanism is
  `landings/src/components/ServiceCard.astro`, whose `status?: "live" | "soon"` prop
  already renders either a "Live now" pill with a CTA or a "Coming soon" pill with
  "On the roadmap".
- **Deployment** — `.github/workflows/deploy-landings.yml` deploys `landings/**` to
  Cloudflare via the shared `cf-deploy` workflow on push to `main`, so a copy change
  ships on merge with no extra step.
- **Alignment** — the platform's `school-portal/landing` Feature in `backstage` owns
  the SEO target list and sitemap; this Feature does not contradict it. The existing
  per-segment pages already satisfy its `music school software` / `language school
  software` targets, so the SEO structure is preserved and only claims change.
- **Pricing source** — `apps/schoolus-app/src/app/register/register-plan-page.component.ts`
  and `checkout.service.ts`; paid prices come from the platform catalogue rather than
  being hardcoded in the landing.

## Not Doing

- **Removing the segment pages or the SEO structure** — both are assets and both stay.
- **Adding the remaining sitemap pages** (FAQ, comparison, per-persona pages) — real
  work from the `school-portal/landing` Feature, but not this stream's job and not
  blocking.
- **Publishing prices on the landing** — the plan step already sells from the
  catalogue; duplicating figures into Astro invites drift.
- **Softening "free to start"** — it is true.

## Open Questions

- **Is a real per-school subdomain planned, or is the path-based slug the answer?**
  Both the `school-portal` Idea and the platform MVP Feature assume
  `<school>.school-portal.app` and an edge Worker resolving it to a `spaceID`; the
  implementation claims a path-based namespace. The copy fix is unblocked either way
  (state what is served today), but the product intent should be settled, because two
  live specs currently assert the subdomain.
- **How forthcoming should "coming soon" be?** Marking fees and messaging "on the
  roadmap" is honest, but a roadmap claim is still a claim. If neither is actually
  next, the stronger option is to drop the cards entirely rather than promise them.

---
*This document follows the https://specscore.md/feature-specification*

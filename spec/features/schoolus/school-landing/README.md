---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: school-landing

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-landing?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-landing?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-landing?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-landing?op=request-change) |
**Status:** Draft
**Date:** 2026-09-02
**Owner:** alex
**Source Ideas:** [school-portal](https://github.com/sneat-co/backstage/blob/main/spec/ideas/school-portal.md)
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
depends on.

It is not the only "Live now" pill. `status="live"` appears **twice** on the apex page:
at `index.astro:141` for **"Timetable & attendance"**, and at `:149` for the messaging
card above. The first is the more damaging of the two, and the easier to miss, because
part of it is nearly true and part of it is a portal claim wearing a timetable's
clothes:

> …take attendance from any device. **Families and students see changes instantly.**

Attendance is deferred outright, the timetable is the pair of tasks gated on the
calendarius pin, and "families and students see changes instantly" describes precisely
the portal that Decision 0001 says cannot ship. A correction scoped to "messaging,
documents and fees" would leave this card standing and the page still lying.

The portal claim itself is on **all four** pages, not two: the apex devotes a full
section to "A parent portal, student portal and teacher portal in one"
(`index.astro:84-118`), and `language-school-software.astro:74-86`,
`music-school-software.astro:74-86` and `tutoring-software.astro:74-86` each repeat it.
Per [Decision 0001](../../../decisions/0001-school-people-are-contacts-not-members.md),
parent and student portals cannot ship on the current read path at all.

The subdomain claim is in **five places across four files** — `index.astro:9` and
`:48`, `language-school-software.astro:21`, `music-school-software.astro:21`, and
`tutoring-software.astro:21` (which says `your-centre.school-portal.app`). The
implemented slug namespace is path-based — `const4schoolus`' own comment gives the
shape as `school-portal.app/s/st-marys-national-school` — so the promised address does
not exist either.

`tutoring-software.astro` deserves its own sentence, because it is the page most likely
to be missed: it is listed in this Feature's own Architecture section but appeared in
no requirement, no acceptance criterion and no task until this revision.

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
**Every** `status="live"` pill on every landing page MUST correspond to a capability
that v1 actually ships, and each MUST be checked individually rather than as a class.
Concretely, this covers both of the apex page's current live pills:

- **"Messaging, documents & fees"** — none of the three exists in any form. The card
  MUST NOT be marked `status="live"`, MUST NOT be described in the present tense, and
  MUST NOT carry a call to action into the app.
- **"Timetable & attendance"** — the timetable is not yet built and attendance is
  deferred outright, so this card MUST NOT be marked `status="live"` either, and its
  copy MUST NOT claim attendance-taking. Its sentence "Families and students see
  changes instantly" is a portal claim and falls under `REQ:no-portal-claims`.

A capability that is genuinely committed MAY be presented as forthcoming using the
existing `status="soon"` treatment. One that is not committed MUST be dropped rather
than moved to a roadmap.

#### REQ: no-portal-claims

The parent-portal and student-portal claims MUST be removed from **all four** landing
pages — the apex and each of the music, language and tutoring pages — since neither
exists nor can exist on the current read path. This includes claims that do not use the
word "portal": any copy stating or implying that families or students see school data,
in any tense that reads as available today, MUST go. The teacher-facing framing MAY
remain, described accurately as what a staff member can do.

Because the family window is **committed and gated on the access-model design** rather
than abandoned, a portal MAY be presented with the existing `status="soon"` treatment
where a forthcoming framing is wanted — that is honest for portals specifically, and
for nothing else on this page.

#### REQ: correct-address-claim

The `your-school.school-portal.app` subdomain claim MUST be replaced with the address
shape the product actually implements, or removed until a subdomain is real, in **all
five** places it appears: `index.astro` (twice), and once each on the music, language
and tutoring pages — where the tutoring page's variant reads
`your-centre.school-portal.app` and will not be found by searching for the apex
wording.

### The segment pages say something only a music or language school would say

#### REQ: segment-specific-copy

The music, language **and tutoring** pages MUST be sharpened past interchangeable
"school software" copy, naming what the v1 product actually does for that segment: for
a **music school**, the roster of pupils and teachers, ensembles and groups, and the
weekly lesson grid with one-to-one and group lessons; for a **language school**, levels
and class groups (A1, B1) as named groups, and the weekly timetable across them; for a
**tutoring centre**, the learner and tutor rosters and the weekly one-to-one schedule.
Claims MUST be limited to what
[school-people](../school-people/README.md),
[school-groups](../school-groups/README.md) and
[school-schedule](../school-schedule/README.md) deliver.

### Free is still free

#### REQ: pricing-claim-stays-true

The "free to start" claim MUST be retained only while a Free plan genuinely exists.
It does today: the registration wizard's plan step treats Free as the default state
("Free is simply what you already are") and renders only Free when the paid
storefront is not sellable, so the claim is accurate and MUST NOT be weakened. The
full lineup this claim sits beside — Free (1 staff member), Pro (up to 9 staff,
$20/month or $200/year) and Business (unlimited staff, $99/month or $990/year),
each with a 3-day free trial — is specified by
[school-plans-and-billing](../school-plans-and-billing/README.md), which is this
claim's pricing source of truth. Any price, seat count or trial term this page or
any landing page states MUST match that Feature rather than being typed here a
second time.

## Acceptance Criteria

### AC: no-live-pill-on-unbuilt (verifies REQ:no-false-live-claims)

**Scenario:** every "Live now" pill names a capability that ships
**Given** all four landing pages
**When** every `ServiceCard` usage passing `status="live"` is enumerated
**Then** each remaining one names a capability v1 ships; in particular neither the "Messaging, documents & fees" card nor the "Timetable & attendance" card is passed `status="live"`, neither claims attendance-taking, and neither carries a call to action into the app.

### AC: portal-claims-removed (verifies REQ:no-portal-claims)

**Scenario:** the site does not promise a parent or student portal
**Given** the apex, music, language **and tutoring** pages
**When** their copy is searched for parent-portal and student-portal claims — including phrasings that avoid the word "portal", such as families or students seeing changes
**Then** none is present in headings, body copy or meta descriptions as an available capability, and any forthcoming framing uses the "Coming soon" treatment rather than the present tense.

### AC: address-claim-matches-implementation (verifies REQ:correct-address-claim)

**Scenario:** the promised address is one the product serves
**Given** all four landing pages
**When** every occurrence of a per-school address claim is enumerated — the two on the apex and one each on the music, language and tutoring pages, the last reading `your-centre.school-portal.app`
**Then** each states the shape the product actually serves, and no page promises a per-school subdomain while the implementation is path-based.

### AC: segment-pages-are-specific (verifies REQ:segment-specific-copy)

**Scenario:** the music page reads as written for music schools
**Given** the music, language and tutoring pages
**When** their feature claims are compared against the v1 Feature set
**Then** each names the segment's own artefacts — ensembles/groups and the weekly lesson grid for music, levels/groups and the timetable for languages, one-to-one lessons and the learner roster for tutoring — and every claim maps to a shipped v1 capability.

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
- **Alignment — and one deliberate contradiction.** The platform's
  `school-portal/landing` Feature in `backstage` owns the SEO target list and sitemap,
  and that part is preserved: the existing per-segment pages already satisfy its
  `music school software` / `language school software` targets, so the SEO structure
  stays and only claims change. But this Feature **does contradict** that Feature's
  `REQ` (`landing:27`), which mandates apex messaging covering "communication … fees"
  and "a branded portal per school on its own subdomain" — exactly the three claims
  removed here. The contradiction is intentional and is the point of this Feature: the
  platform Feature describes the product School Portal intends to be, and this one
  describes what it may honestly say while that product does not exist. **The
  `backstage` Feature must be amended to match**, or the correction will be reverted by
  the next reader who checks the tree for consistency.
- **Pricing source** — [school-plans-and-billing](../school-plans-and-billing/README.md)
  is the pricing source of truth (Free/Pro/Business tiers, trial and seat rules);
  the live mechanism is `apps/schoolus-app/src/app/register/register-plan-page.component.ts`
  and `checkout.service.ts`, which read paid prices from the platform catalogue
  rather than the landing hardcoding them.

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
*Closed by this revision:* **how forthcoming should "coming soon" be?** The answer
differs per capability, which is why the question looked hard. **Parent and student
portals are committed** and gated only on the access-model design, so "coming soon" is
an honest framing for them. **Messaging, documents and fees are not committed** — no
model, no endpoint, no screen, and no decision to build them — so those cards are
**dropped rather than moved to a roadmap**, because a roadmap entry is still a promise
and this Feature exists to stop the page making promises.

---
*This document follows the https://specscore.org/feature-specification*

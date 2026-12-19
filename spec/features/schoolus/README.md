---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: School Portal for music & language schools (schoolus)

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus?op=request-change) |
**Status:** Draft
**Date:** 2026-09-02
**Owner:** alex
**Source Ideas:** [school-portal](https://github.com/sneat-co/backstage/blob/main/spec/ideas/school-portal.md)
**Supersedes:** —

## Summary

The v1 admin surface of School Portal for music schools and language schools.

It covers the two named beachhead segments. A school is already a Sneat
`company` Space carrying the `schoolus` module marker, registered through the live
unified `/register` wizard. This Feature tree specifies what the *inside* of that
Space becomes: a school overview and side menu, Teachers / Students / Parents as
role-filtered contact lists, Groups as tags on the school's own contacts, a weekly
Schedule read from Calendarius, staff invites over Invitus, and landing copy that
stops claiming what does not exist.

Every surface here is a **port of a mechanism already running in production in
`sneat-club`**, not a new invention. The child Features name the exact source files.
The load-bearing scope decision — that v1 is a **staff-only** product — is forced by
a platform fact and is recorded in
[Decision 0001](../../decisions/0001-school-people-are-contacts-not-members.md).

## Contents

| Child | Description |
|---|---|
| [school-navigation](school-navigation/README.md) | The school overview page and the five-item side menu, ported from `club-menu-items.ts` with the route-coverage test that keeps them honest. |
| [school-people](school-people/README.md) | Teachers, Students and Parents as ONE contacts component filtered by route `data`, over `CONTACTUS_SPACE_SERVICE`. |
| [school-groups](school-groups/README.md) | A Group (music ensemble, language level) as a named grouping of the school's own contacts — one canonical record per person, no child Space, no new space type. |
| [school-schedule](school-schedule/README.md) | The weekly lesson schedule as a read-only surface over Calendarius recurring happenings, with an honest empty state. |
| [staff-invites](staff-invites/README.md) | Inviting a teacher or administrator over the Invitus chain, reusing the shared contactus invite and join pages. |
| [school-landing](school-landing/README.md) | Landing copy sharpened for music and language schools, and corrected so no unbuilt capability is marked "Live now". |
| [family-window](family-window/README.md) | The parent-facing surface — a parent sees only their own child, and the child's lessons surface on the family calendar. A stub over the platform Window model; not in v1. |
| [room-hire-and-enrolment-policy](room-hire-and-enrolment-policy/README.md) | Letting rooms the way a community centre does, and marking a class immediately bookable or needing confirmation with age/gender limits — over the platform Reservation model, with no mechanism of its own. |
| [school-plans-and-billing](school-plans-and-billing/README.md) | Free/Pro/Business plans, 3-day trial, seat-limit enforcement and the upgrade path — the pricing source of truth for school-landing's pricing claim. |

## Problem

School Portal today is a registration funnel attached to an empty room. The
`/register` wizard is live on `school-portal.app` and mints a real `company` Space
with the `schoolus` module marker; the backend has real `create_class`,
`enrol_student`, `mark_attendance` and `record_grade` endpoints registered in the
host. But the space-scoped app behind that funnel is a single page whose entire body
is the literal text "School Portal" and a heading "Classes" — no list, no data, no
navigation beyond one menu row. An owner who completes registration lands on nothing.

Meanwhile the marketing site sells a different product from the one that exists. The
apex page marks **"Messaging, documents & fees"** as `status="live"`, and the music
and language pages promise practice notes, sheet-music sharing and fee tracking.
None of messaging, documents or fees exists in any form — not a model, not an
endpoint, not a screen. This is the failure mode that outlives a bad sprint: the
first real music-school owner to arrive will discover the gap in under a minute.

The temptation this creates is precisely the one that must be refused. The frontend
already has a `SchoolusService.getTimetable()` that issues
`GET /v0/schoolus/timetable` — an endpoint the backend **does not register**, so the
call 404s. The cheap way to make a Schedule screen "work" is to mock that response.
That is forbidden: an extension backend is never mocked, and an honest empty state is
always the correct alternative.

The deeper problem is that the obvious next move — invite the parents, ship the
parent portal — is unsafe today, and not obviously so. That is the subject of
[Decision 0001](../../decisions/0001-school-people-are-contacts-not-members.md).

## Behavior

### v1 is the staff surface, and only the staff surface

#### REQ: staff-only-v1

Every surface specified in this Feature tree MUST be reachable only by a **member of
the school Space** — the owner, an administrator or a teacher. School Portal v1 MUST
NOT invite students or parents into the Space, MUST NOT present a parent portal or a
student portal, and MUST NOT describe either as available.

This is not a scoping preference; it is forced. The deployed Firestore rule for
space-scoped data is

```
match /spaces/{space}/{document=**} {
    allow list, read: if isSpaceItemGrantedToUser(database, space);
}
```

which grants a signed-in user read access to the **entire** subtree of any Space
whose `userIDs` contains their uid — and `facade4invitus/claim_personal_invite.go`
adds exactly that uid on `AddUserID(uid)` when an invite is accepted. A parent
invited into a school today could therefore read every class, every enrolment, every
attendance mark and every grade in that school. Shipping a parent portal on the
current read path would violate the platform's own
`school-portal/roles-permissions#ac:parent-cannot-see-other-family`. The read
authority that would make it safe does not exist and is founder-gated.

### Capability comes from existing mechanisms, not new domain logic

#### REQ: port-do-not-invent

Each surface MUST be implemented by porting the named production mechanism from
`sneat-club` or by consuming a published extension contract, and MUST NOT introduce a
parallel implementation of a capability an existing extension owns. Contact data MUST
be reached through the injected `CONTACTUS_SPACE_SERVICE` token from
`@sneat/extension-contactus-contract`; Groups MUST be carried on those same contacts
through the live `contactus/create_contact` and `contactus/update_contact` endpoints
rather than by any new record or Space; schedule data MUST come from Calendarius. No
surface may import another extension's runtime.

### The staff-only boundary is enforced by a test, not by prose

#### REQ: staff-only-is-executable

The staff-only boundary MUST be verified by an automated check that fails the build,
not by review. Specifically, a test MUST assert that **no route in the app's route
tables carries `inviteRole` set to `student` or `parent`**, and that the code path
which creates a student or a parent calls `contactus/create_contact` and **never**
`contactus/create_member`. The distinction is load-bearing rather than stylistic:
`create_member` force-appends the platform `member` role, and
`claim_personal_invite.go` then writes the claimant's uid into `space.userIDs`
unconditionally — which is exactly the whole-subtree read grant `REQ:staff-only-v1`
exists to prevent.

### An unbuilt capability is shown as absent, never as empty and never as fake

#### REQ: honest-placeholders

Where a surface has no real data path, it MUST say so plainly and MUST NOT fabricate
one. Specifically: no mocked or stubbed response may stand in for an extension
backend; a call to an endpoint that is not registered MUST be removed rather than
faked; and a screen whose backing capability does not exist yet MUST either be
omitted from navigation or state that the capability is not available yet. An empty
list caused by *no data* MUST read differently from a surface whose *capability* does
not exist.

### Reads come from Firestore, writes go through the API

#### REQ: read-path

Signed-in, space-scoped surfaces MUST read their data directly from Firestore,
member-gated by the deployed rules, rather than through new server read endpoints —
the platform read convention. All mutations MUST continue to go through the Sneat
API, because the same rules grant **no** client write access. A surface that appears
to need a new read endpoint MUST be re-examined against this convention first, and
any genuine exception recorded as an Open Question rather than built.

One exception is already foreseen and is named here so it is not "corrected" back into
the convention by a later reader: **the parent and student portals cannot satisfy this
REQ**. A family member has no entry in the Space's `userIDs`, so the deployed rules
deny their reads by default — correctly — and their data must therefore come from
server-side, role-scoped read endpoints. When the access-model design lands it MUST
amend this REQ explicitly rather than quietly working around it.

## Acceptance Criteria

### AC: no-parent-or-student-access (verifies REQ:staff-only-v1)

**Scenario:** v1 exposes no student or parent entry point
**Given** the School Portal app as shipped for v1
**When** its routes, navigation and invite surfaces are enumerated
**Then** no route, menu item, invite role or landing claim offers a parent portal or a student portal, and no invite flow can add a student or parent to the school Space.

### AC: staff-only-guard-is-a-test (verifies REQ:staff-only-is-executable)

**Scenario:** the boundary fails the build rather than the review
**Given** the app's route tables and the person-creation code path
**When** the staff-only guard test runs
**Then** it fails naming the offending route if any route `data` carries `inviteRole` of `student` or `parent`, and it fails if the student- or parent-creation path posts to `contactus/create_member` instead of `contactus/create_contact`.

### AC: admin-journey-walks-end-to-end (verifies REQ:port-do-not-invent)

**Scenario:** the whole v1 admin journey works in a production bundle
**Given** an authenticated, seeded school Space in a built artifact
**When** an administrator registers, invites a teacher, adds a student, creates a group with that student in it, and opens the week
**Then** each step is asserted by the mechanism it uses — a member contact created with the `teacher` role and an invite minted, a student created via `create_contact`, the student's own contact carrying the group tag, and the schedule reading Calendarius — rather than by a screen having rendered.

**Gated on Groups and Schedule.** Two of the five steps above — "creates a
group with that student in it" and "opens the week" — have no mechanism to
assert against until Task 8 (Groups) and Tasks 10–11 (Schedule) of the
[v1 plan](../../plans/music-language-school-v1.md) ship; both are deferred out
of v1's initial cut (see their task bodies for why). This AC is not walkable,
in whole or in a shipped-surfaces subset, until then — recorded here rather
than quietly narrowed, because the five-step journey is the actual scope
Task 15 commits to, not a smaller one. Task 15 itself is correspondingly
blocked on Tasks 8 and 11, not merely unscheduled.

### AC: contacts-read-through-contract (verifies REQ:port-do-not-invent)

**Scenario:** people surfaces consume the contactus contract, not its runtime
**Given** the Teachers, Students and Parents surfaces
**When** they load their data
**Then** they obtain it via the injected `CONTACTUS_SPACE_SERVICE` token, with `@sneat/extension-contactus*` declared as dependencies and no import of another extension's internal implementation.

### AC: dead-endpoint-removed (verifies REQ:honest-placeholders)

**Scenario:** the unbacked timetable call is dropped rather than mocked
**Given** `SchoolusService.getTimetable()`, which calls `GET /v0/schoolus/timetable` — a route `api4schoolus/routes.go` does not register
**When** the Schedule surface is built
**Then** `SchoolusService` stops implementing that member — via `implements Omit<ISchoolusService, 'getTimetable'>` — so nothing in this app can call it, the Schedule surface reads Calendarius instead, and no mock, stub or fixture stands in for a schoolus backend response.

**As shipped (Task 9, PR #25):** the member still stands in the *published*
`@sneat/extension-schoolus-contract` — `Omit<>` only removes it from what this
app *consumes*, which is the honest spelling of "this app does not implement
that, on purpose" available without a cross-repo release. Removing it from the
contract itself is a follow-up: a version bump and publish of
`@sneat/extension-schoolus-contract` in its own repo, with this app's pin
updated in the same change. Not claimed done here.

### AC: firestore-read-member-gated (verifies REQ:read-path)

**Scenario:** a space surface reads Firestore directly
**Given** a signed-in member of a school Space
**When** a space-scoped surface loads its data
**Then** the data is read directly from Firestore under `/spaces/{spaceID}/...`, gated by the deployed member rules, with no new server-side read endpoint added for it, and every mutation still posted to the Sneat API.

## Architecture & Dependencies

- **Owning Space** — a school is a `company` Space carrying the `schoolus` marker in
  `SpaceDbo.Modules`, per `const4schoolus.SpaceRegistrationProfile` and sneat-specs
  decision 0006. No new space type is introduced anywhere in this tree.
- **Blueprint repo** — `sneat-club`, live in production. Each child Feature names the
  exact file it ports. The two products are structurally twins: same Angular 22 /
  Ionic 9 / zoneless stack, same `@sneat/*` 0.27 line, same
  `@sneat/extension-contactus*` 0.14 line, same space-menu-in-a-named-outlet shell.
- **Composed extensions (contract only)** — `contactus`
  (`@sneat/extension-contactus-contract`, `-ui`) for people and invites;
  `spaceus` for the school Space itself; `calendarius`
  (`@sneat/extension-calendarius-contract`) for the schedule. All already declared in
  `package.json`.
- **Backend** — `github.com/sneat-co/schoolus/backend`, registered into the host by
  `sneat-go/pkg/modules/schoolus`. v1 adds **no new backend endpoints**; the existing
  four are sufficient for what v1 ships, and `sneat-go` is out of scope for this work.
- **Segment lens** — `SchoolType` in the published contract already enumerates
  `'language'` and `'music'`, so the segment needs no contract change to be nameable.
  It is, however, not yet *persisted* anywhere — see Open Questions.

## Not Doing

- **Parent and student portals** — **committed, and gated on the access-model design,
  which is now written.** Not "maybe never": the family window is a decided direction,
  and what stood between it and this repo was one piece of architecture — a read
  authority that can answer "this parent, these children" without handing the whole
  Space over. That architecture is now specified as a platform capability at
  [`backstage/WINDOW-MODEL.md`](https://github.com/sneat-co/backstage/blob/main/WINDOW-MODEL.md)
  ([ADR 0022](https://github.com/sneat-co/backstage/blob/main/docs/decisions/0022-window-model-non-member-scoped-access-and-cross-space-projection.md)),
  and its schoolus consumer is stubbed at [family-window](family-window/README.md).
  v1 still ships without it — the capability is designed, not built — but the reason
  is now sequencing rather than an unanswered question. See
  [Decision 0001](../../decisions/0001-school-people-are-contacts-not-members.md) and
  the plan's Section B.
- **Messaging, announcements, documents and fees** — no model, no endpoint, no
  screen anywhere in the ecosystem slice this product composes. **Genuinely
  uncommitted**, unlike the portals: v1 removes the claims rather than moving them to a
  roadmap, because a roadmap entry is still a promise.
- **i18n** — no translation layer, no locale switch, no per-locale copy in v1. This is
  a deliberate omission and an uncomfortable one, since the named beachhead is
  *language schools*: the sibling `communitycentrum` already ships a typed system
  (`LangCode 'en' | 'pl' | 'fr' | 'de'`, per-locale copy and a language service) this
  repo could adopt wholesale, and nothing in this tree or this repo mentions i18n at
  all today. It is out of v1 because v1's only audience is the school **owner**, who
  arrived through an English-language landing page and chose it, and because extracting
  strings from five screens later is cheaper than carrying a translation layer through
  a scope that is still moving. **The commitment is v1.1**: adopt
  `communitycentrum`'s language service and extract these surfaces' strings, before any
  parent- or student-facing surface ships — a family-facing screen in a language the
  family does not read is a different order of problem from an admin one.
- **Accessibility beyond the Ionic defaults** — v1 holds to what the component library
  gives and states it as the floor: every navigable row is a real link with an
  accessible name, every action is operable from the keyboard, and no state is carried
  by colour alone. It does **not** include a screen-reader pass, a contrast audit or
  focus management across route transitions, and it does not claim to be accessible.
  The reason is the same one driving the landing-page corrections: an unverified
  accessibility claim is a lie of the same species. The audit belongs with the first
  surface a family, rather than an administrator, will use.
- **Attendance registers and grade entry screens** — the *endpoints* exist
  (`mark_attendance`, `record_grade`), but both key off a `lessonID` that nothing
  currently mints, and grades are a poor fit for the music/language segment. Deferred
  with reasons in the plan.
- **New space types, new backend endpoints, new read endpoints** — explicitly out of
  scope; every v1 surface is reachable with what is deployed.
- **Public, no-auth surfaces** — the Firestore rules are membership-gated, so any
  anonymous surface needs server-side reads that do not exist. Same blocker
  NoticeBoard hit in its own public-calendar work.
- **Touching `sneat-go` or `sneat-apps`** — out of scope for this stream.

## Open Questions

- **Where does a school's `schoolType` live?** `ISchoolProfileDbo` in the published
  contract carries `schoolType`, `timezone` and `campuses`, but the backend's
  per-space aggregate `SchoolusSpaceDbo` holds **only** `Classes`. So the app cannot
  currently tell a music school from a language school, and the registration wizard
  never asks. v1 works without it (nothing branches on type), but every
  segment-specific affordance after v1 needs it. Persisting it is a small backend
  change in this repo — worth doing, but it is a write path and therefore a new
  endpoint, which v1 deliberately avoids.
- **Do `sneat-go`'s pinned backend and this repo's `main` need reconciling?**
  `sneat-go/go.mod` pins `github.com/sneat-co/schoolus/backend v0.1.3` while this
  repo is tagged `backend/v0.2.3`. The diff is only `go.mod`/`go.sum` bumps, so no
  behaviour is missing in production — but the pin will need moving before any
  backend change here reaches the host, and that is a `sneat-go` PR.
- **Should the `school-portal` Feature tree in `backstage` move here?** The
  product-level Features live in `backstage/spec/features/school-portal/` and are
  named by the `school-portal` Idea's `Promotes To`. This tree is deliberately
  narrower — implementation-level, one repo. Every artifact here now declares the
  `school-portal` Idea as its `Source Ideas` (the cross-repo URL form `sourcer` uses),
  so the deferral of the Idea's MVP requirements is visible from the product graph
  rather than invisible behind a `—`. What remains open is whether the two trees stay
  split at all, or whether `backstage`'s product-level Features should absorb this one
  once v1 ships.

---
*This document follows the https://specscore.org/feature-specification*

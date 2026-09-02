---
format: https://specscore.md/plan-specification
status: Draft
---
# Plan: Music & language school v1

**Status:** Draft
**Source:** none
**Date:** 2026-09-02
**Owner:** alex
**Supersedes:** —

## Summary

How School Portal goes from a registration funnel attached to an empty page to a
usable admin product for a music or language school — the two named beachhead
segments — using almost nothing but mechanisms already running in production
elsewhere in the fleet.

The plan is deliberately lopsided. Nine of the twelve tasks need no founder input and
no repo outside this one; they are ports of `sneat-club` surfaces and consumption of
live platform endpoints. The remaining work is either blocked on a decision that only
the founder can take (parent and student access) or on a `sneat-go` pin that this
stream may not touch. Section **B** names each blocked item and why, rather than
letting them sit unlabelled in a backlog.

The governing constraint is recorded in
[Decision 0001](../decisions/0001-school-people-are-contacts-not-members.md):
v1 is a **staff-only** product, because the deployed Firestore rules grant any Space
member read of the Space's entire subtree, and accepting an invite makes you one.

## Approach

**First, stop lying** (Task 1). The landing marks messaging, documents and fees as
"Live now" and sells parent and student portals. Every day that stands is a day a real
music-school owner can register on a false promise. It is also the cheapest task in the
plan — the `ServiceCard` component already renders a "Coming soon" state — so it goes
first on cost-benefit alone, not merely on principle.

**Then make the space habitable** (Tasks 2–4). The menu and the overview come before
any individual surface, because a surface with no way to reach it is not shipped. Task
2 brings the menu array and the route-coverage test together, so the very first thing
the product gains is the guard that stops the menu drifting from the router.

**Then the people** (Tasks 5–7), which is where the reuse is densest: one component
serving three routes, over contactus contracts the app already depends on. Task 7
(staff invites) is separated from Tasks 5–6 because it is the one people-surface that
crosses the membership boundary, and the boundary is the thing most likely to be got
wrong by someone who has not read Decision 0001.

**Then the groups** (Task 8), which is a near-verbatim port and unlocks the segment's
central noun with zero backend work.

**Then the schedule** (Tasks 9–11), sequenced last among the build tasks because it is
the only one with an external dependency that is genuinely not ready. Task 9 removes
the dead `getTimetable()` call and can land immediately; Tasks 10–11 build the real
surface and are gated on the calendarius pin (see Task 10's note).

**Finally, prove it** (Task 12) by walking the whole thing in a production bundle,
which is the only gate that has historically caught this app's worst failure mode.

Two things are deliberately absent from the ordering. There is no "set up the data
model" task, because v1 adds no models. And there is no backend task at all: every
endpoint v1 calls is already deployed and registered.

## Section A — No founder input required

Tasks 1–9 and 12 need no decision from anyone and touch only this repo. They are the
plan's spine and can start immediately.

## Section B — Founder-gated or later, with reasons

| Deferred | Why it is not in v1 |
|---|---|
| **Parent portal / student portal** | Founder-gated on the read-authority decision. The deployed rules are membership-wide, so an invited parent can read every child's records in the school. Needs either server-side role-scoped read endpoints (which `school-portal/school-portal-mvp` Open Question 1 recommends and this stream may not add) or a proven role-aware rules design. See [Decision 0001](../decisions/0001-school-people-are-contacts-not-members.md). |
| **Inviting students and parents** | Same blocker — the invite claim path calls `AddUserID(uid)`, which is what grants the whole-space read. |
| **Messaging, announcements, documents** | No model, no endpoint, no screen anywhere in the composed slice. Genuinely unbuilt, not merely unwired. Landing claims removed in Task 1. |
| **Fees and invoicing** | Would compose `debtus`/`taxus`, neither of which is a dependency of this app, and it touches real money — an outward-facing decision, not an implementation one. |
| **Per-participant lesson pricing** | The backend has slot-level `perPerson`/`perAsset` terms but they are **absent from the published TypeScript contract**, so consuming them means reading untyped raw fields. Needs a contract release in `sneat-ext-contracts`. |
| **Revenue / budget projection from lesson prices** | No consumer exists anywhere in the fleet. `budgetus` is an empty skeleton and the `RecurringHappeningsFacade` contract carries neither prices nor participants. This is new work, not reuse. |
| **Per-lesson attendance registers** | `mark_attendance` is live but keys off a `lessonID` that nothing mints — a Calendarius occurrence is not a schoolus lesson record. Bridging them is a modelling decision needing a backend change and a `sneat-go` pin move. |
| **Grades** | `record_grade` is live, but grades are a poor fit for the segment (a music school tracks progress, not marks) and the endpoint has the same `enrolmentID` dependency as attendance. |
| **Classes via `create_class` / `enrol_student`** | Blocked: `AcademicYearID` is a required validated field and nothing can create an academic year. See [Decision 0002](../decisions/0002-groups-are-child-spaces.md). |
| **Rooms** | Would need an Assetus dependency to manage a list most schools of this size keep in their head. Revisit on demand. |
| **Public, no-auth surfaces** (a public timetable, a bookable trial lesson) | Firestore rules are membership-gated, so any anonymous surface needs server-side reads that do not exist — the same wall NoticeBoard hit. Trial booking would additionally need `bookius`, whose endpoints are stubs. |
| **Persisting `schoolType`** | `ISchoolProfileDbo` carries it, but the backend aggregate holds only `Classes`, so the app cannot tell a music school from a language school. Small backend change + a `sneat-go` pin move; nothing in v1 branches on it. |
| **Moving the `sneat-go` calendarius pin (v0.6.5 → v0.6.15)** | Out of scope by instruction. Cross-repo coordination item; blocks Tasks 10–11. |
| **New space types, new backend endpoints, new read endpoints** | Explicitly out of scope; v1 needs none. |

## Section C — Reuse ledger

| Capability | Reused mechanism | Gap | Who would close it |
|---|---|---|---|
| School tenancy | `company` Space + `schoolus` module marker; `/register` wizard live | None | — |
| Side menu + route coverage | `club-menu-items.ts` + `sneatclub-routing.spec.ts` route-coverage test | None — straight port | `schoolus` (this repo) |
| Space shell / menu outlet | `schoolus-space.routes.ts` already mounts the menu outlet | None | — |
| Teachers / Students / Parents | `ClubContactsPageComponent` + route `data` payloads; `CONTACTUS_SPACE_SERVICE` | None. `IContactBrief.roles` is free-form `string[]`, so `teacher`/`student`/`parent` need **no** upstream change | `schoolus` |
| Contact list / details / forms UI | `@sneat/extension-contactus-ui` (`contacts-list`, `contact-details`, `basic-contact-form`, `contact-role-badges`) | None — already a dependency at `^0.14.0` | — |
| Parent↔student relationship | contactus relationships | **Unconfirmed** — the exact contract call was not verified | `contactus` if missing; else `schoolus` |
| Groups | `spaces/create_child_space` + `list_child_spaces`, type `team`; `ChildSpacesService` port | None. URL says `team`; UI says Group | `schoolus` |
| Group ↔ lesson link | — | **Open** — no mechanism relates a child Space to a happening | Design decision; possibly `schoolus` |
| Staff invites | `contactus/create_member` + `invites/*` + shared `InviteMemberPageComponent` / `JoinSpacePageComponent` | None; join route must be `/join/company`, not `club` | `schoolus` |
| Weekly schedule data | Calendarius recurring happenings; Firestore read at `/spaces/{id}/ext/calendarius/` | **Deployed version too old** — host pins `v0.6.5`; participant/price fixes are `v0.6.14`/`v0.6.15` | `sneat-go` (pin bump) |
| Lesson participants | `POST /v0/happenings/add_participants` | Role is the literal `"participant"` — no teacher/student distinction on the happening; must be resolved from the contact's own roles | `calendarius` if a typed role is wanted |
| Lesson price | `POST /v0/happenings/set_prices`; `IHappeningPrice` in the contract | Per-happening only. Per-slot `perPerson` exists in Go but **not in the TS contract** | `sneat-ext-contracts` |
| Weekly grid component | `CalendarComponent` / `CalendarWeekComponent` | Requires adding `@sneat/extension-calendarius-ui`/`-runtime`; only `-contract` is declared today | `schoolus` (dependency decision) |
| Landing honesty | `ServiceCard`'s existing `status` prop | None — the mechanism is already there | `schoolus` |
| Landing deploy | `cf-deploy` shared workflow on push to `main` | None | — |
| Prod-bundle safety | `prod-smoke.yml` + `prod-smoke.spec.ts` route walk | None — but every new route must be added to `ROUTES` | `schoolus` |

**Mock-temptation flags.** Three places invite a fake and must not get one.
`SchoolusService.getTimetable()` calls a 404 route — **delete it**, do not stub it
(Task 9). The Schedule surface is empty until lessons exist — **honest empty state**,
not seeded fixtures. `create_class` looks callable but needs a non-existent academic
year — **do not mint a synthetic id** to satisfy the validator.

## Tasks

### Task 1: Make the landing tell the truth

**Id:** task-1
**Verifies:** schoolus/school-landing#ac:no-live-pill-on-unbuilt
**Depends-On:** —
**Status:** planning
**Size:** S

Flip the "Messaging, documents & fees" card off `status="live"`, remove the parent- and
student-portal sections from the apex and both segment pages, and replace the
`your-school.school-portal.app` claim with the address the product actually serves.
Copy-only; ships to Cloudflare on merge.

### Task 2: School menu as data, with the route-coverage test

**Id:** task-2
**Verifies:** schoolus/school-navigation#ac:every-menu-item-routes
**Depends-On:** —
**Status:** planning
**Size:** S

Port `club-menu-items.ts` to a `schoolMenuItems` array (Teachers, Students, Parents,
Groups, Schedule) plus `schoolMenuItemsFor(isChildSpace)`, wire it into
`schoolus-space-menu.component`, and port the `'has a route for every side-menu item'`
test. Routes may be placeholders at this point; the test is the deliverable.

### Task 3: Segment-appropriate menu and Group-space variant

**Id:** task-3
**Verifies:** schoolus/school-navigation#ac:menu-shows-five-school-items
**Depends-On:** 2
**Status:** planning
**Size:** S

Render the five items with their icons and space-scoped links, and drop the Groups
item when the active Space is a child Space. Add every new route to the
`prod-smoke.spec.ts` `ROUTES` array.

### Task 4: School overview page

**Id:** task-4
**Verifies:** schoolus/school-navigation#ac:overview-replaces-placeholder
**Depends-On:** 3
**Status:** planning
**Size:** M

Replace the two-heading placeholder with a real overview: the school's title,
navigable cards into the five surfaces, and the below-`lg` menu card built from the
same array. On a Group Space, show the group's roster and a link up to the school
instead. No counts or summaries for capabilities that do not exist.

### Task 5: Wire contactus into the app

**Id:** task-5
**Verifies:** schoolus/school-people#ac:no-person-data-in-schoolus
**Depends-On:** —
**Status:** planning
**Size:** S

Add `provideContactus()` to the app bootstrap alongside `provideSchoolus()`, and port
`sneat-club`'s `space-route-di.spec.ts` DI-regression guard — the missing-provider
failure it catches appears only when a real space route activates with both outlets
rendering, which is exactly how this app previously shipped an NG0201.

### Task 6: Teachers, Students and Parents as one filtered component

**Id:** task-6
**Verifies:** schoolus/school-people#ac:three-routes-one-component
**Depends-On:** 5
**Status:** planning
**Size:** M

Port `ClubContactsPageComponent` as a school contacts page with an
`{title, emoji, roles, inviteRole?}` route-data payload, mounted at `teachers`,
`students` and `parents`. Roles: `teacher` plus `owner`/`administrator`/`principal`
for Teachers; `student`; `parent`. Reuse `@sneat/extension-contactus-ui` list
components. Actionable empty states. Add a person-details route. No invite affordance
and no "not joined yet" badge on Students or Parents.

### Task 7: Staff invites and the join landing

**Id:** task-7
**Verifies:** schoolus/staff-invites#ac:teacher-invited-and-joins
**Depends-On:** 6
**Status:** planning
**Size:** M

Add the unguarded `join/:spaceType` route mounting the shared `JoinSpacePageComponent`,
an `invite/:role` route mounting the shared `InviteMemberPageComponent` restricted to
staff roles, `copyInviteLink()` on a staff member's details page reusing any
outstanding invite, and the "not joined yet" badge on Teachers only. Verify generated
links are `/join/company`.

> **Boundary, not a detail:** read
> [Decision 0001](../decisions/0001-school-people-are-contacts-not-members.md) before
> starting. Claiming an invite calls `AddUserID(uid)`, and the Firestore rules then
> grant that uid read of the school's entire subtree. Extending this task to students
> or parents is a privacy defect, not a feature.

### Task 8: Groups as child Spaces

**Id:** task-8
**Verifies:** schoolus/school-groups#ac:group-created-as-child-space
**Depends-On:** 6
**Status:** planning
**Size:** M

Port `ChildSpacesService` (`listChildSpaces` / `createChildSpace`), a Groups list with
an empty state, a one-field create form with a `requestID` minted on open, and a Group
page showing the roster (the Task 6 component with the Group's `spaceID`) and a link up
to the school. Redirect to the new Group on create. "Group" everywhere in the UI;
`team` only in the API and the URL.

### Task 9: Delete the dead timetable call

**Id:** task-9
**Verifies:** schoolus/school-schedule#ac:no-mocked-timetable
**Depends-On:** —
**Status:** planning
**Size:** S

Remove `getTimetable()` from `SchoolusService` and the timetable-retrieval member from
the consumed `ISchoolusService` surface. It calls `GET /v0/schoolus/timetable`, which
`api4schoolus/routes.go` does not register and which returns 404 in production. Delete;
do not stub. May need a coordinated release of
`@sneat/extension-schoolus-contract` if the interface member is removed there too.

### Task 10: Weekly schedule read surface

**Id:** task-10
**Verifies:** schoolus/school-schedule#ac:weekly-lessons-render
**Depends-On:** 4, 9
**Status:** planning
**Size:** M

Read the school's recurring happenings directly from Firestore — the
`recurringHappenings` brief map on `/spaces/{spaceID}/ext/calendarius` and/or the
`happenings` collection — and lay them out on a weekly grid by weekday code. Decide
during the task whether to reuse `CalendarWeekComponent` (two new package
dependencies) or build a small read-only grid; record the choice. Honest empty state
for a school with no lessons.

> **Gated:** `sneat-go` pins `calendarius/backend v0.6.5`, while the participant and
> price fixes are `v0.6.14`/`v0.6.15`. The read path works regardless, but do not
> declare this task done against multi-participant priced lessons until the pin has
> moved — that is a `sneat-go` PR, out of this stream's scope.

### Task 11: Lesson detail — participants and price

**Id:** task-11
**Verifies:** schoolus/school-schedule#ac:lesson-shows-teacher-and-students
**Depends-On:** 10
**Status:** planning
**Size:** M

Open a lesson to show its participants resolved to contactus names by id, and its
price when one is set — and nothing where one is not. Whether this task also *creates*
lessons (via the live `create_happening` / `add_slot` / `add_participants` /
`set_prices` endpoints) is an open question below; without it the Schedule surface is
permanently empty.

### Task 12: Walk v1 in a production bundle

**Id:** task-12
**Verifies:** schoolus/school-navigation#ac:menu-shows-five-school-items
**Depends-On:** 1, 7, 8, 11
**Status:** planning
**Size:** M

Extend `prod-smoke.spec.ts` to cover every v1 route including `join/company` and the
group and lesson details, and add an e2e that walks the admin journey — register,
invite a teacher, add a student, create a group, place the student in it, see the
week — asserting the mechanism at each step rather than that a screen rendered. This
is the gate that catches the duplicate-`@sneat/ui` NG0201 class of failure, which unit
tests do not.

## Open Questions

Ranked. Only the first two are candidates for the founder; the rest are engineering
calls that the implementing agent can take with the evidence recorded here.

1. **Do parent and student portals get a server-side scoped read authority, or a
   proven role-aware Firestore-rules design?** *(founder / architecture — blocks the
   entire portal half of the product)* This has been open since
   `school-portal/school-portal-mvp` was written and is the single decision that
   decides whether School Portal is an admin tool or the family-first product the
   landing describes. v1 ships without it; v2 cannot.
2. **Is the per-school subdomain real?** *(founder / product)* The `school-portal`
   Idea and the platform MVP Feature both assert
   `<school>.school-portal.app` resolving to a `spaceID`; the implementation claims a
   path-based slug namespace. Two live specs assert something the code does not do.
   Task 1 is unblocked either way (state what is served today), but the intent should
   be settled before more copy is written against it.
3. **How does a lesson relate to a Group?** *(engineering)* Participants on the
   happening (duplicates the roster, drifts), the happening living in the Group's own
   Space (clean but scatters lessons), or a schoolus link record (backend change).
   Blocks the group-aware part of Tasks 10–11, not the schedule itself.
4. **Does the Schedule create lessons, or only read them?** *(engineering)*
   Read-only is honest but leaves the surface permanently empty, since nothing else in
   School Portal creates a happening. Creating uses live endpoints and stays within the
   read convention. The plan assumes create-and-read; Task 11 carries the risk.
5. **Reuse `CalendarWeekComponent` or build a small grid?** *(engineering)* Reuse buys
   a mature component for two new dependencies on a bundle with an NG0201
   duplicate-instance history. Decided inside Task 10.
6. **Does a typed parent↔student relationship exist in contactus today?** *(engineering)*
   If it needs an upstream addition, the link is deferred and the two lists still ship.
7. **Should `pupil` be tolerated as a read-time synonym for `student`?** *(engineering)*
   Cheap insurance if any data used contactus' `MemberRoleEducation` vocabulary; a
   one-line check settles it.
8. **Should the `school-portal` Feature tree in `backstage` move into this repo?**
   *(process)* This tree is narrower and declares `Source Ideas: —`, mirroring
   `communitycentrum`. Confirm the split is intended.

---
*This document follows the https://specscore.md/plan-specification*

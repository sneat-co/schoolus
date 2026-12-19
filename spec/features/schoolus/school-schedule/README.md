---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: school-schedule

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-schedule?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-schedule?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-schedule?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-schedule?op=request-change) |
**Status:** Draft
**Date:** 2026-09-02
**Owner:** alex
**Source Ideas:** [school-portal](https://github.com/sneat-co/backstage/blob/main/spec/ideas/school-portal.md)
**Supersedes:** —

## Summary

The weekly lesson grid, as a **Calendarius surface**: a lesson is a recurring
happening in the school's Space, its teacher and students are its participants, and
its price is the happening's price. Read directly from Firestore under
`/spaces/{spaceID}/ext/calendarius/`, per the platform read convention. The dead
`getTimetable()` call is deleted rather than mocked.

## Problem

The timetable is the second artefact a music or language school lives in, after the
student list. It is also where this product currently contains its most concrete
defect and its strongest temptation.

`SchoolusService.getTimetable()` issues `GET /v0/schoolus/timetable`. That route is
**not registered** — `api4schoolus/routes.go` declares four POST routes and no
timetable — and a live probe of `api.sneat.cloud` returns `404` for it while a real
route such as `happenings/set_prices` returns `401`. The method has never worked. The
cheapest way to get a Schedule screen shipping is to stub its response, and that is
exactly the forbidden move: an extension backend is never mocked.

The right answer is that `schoolus` should not own a timetable at all. Calendarius
already models recurring happenings with weekday slots, participants and prices —
that is what the composition thesis is for. What has not been true until now is that
the pieces worked: two bugs fixed on 2026-09-01 meant that setting a price on a
recurring happening **silently wiped every participant** from its brief
(`backend/v0.6.14`), and adding several participants at once **kept only the last**
(`backend/v0.6.15`). Both are fixed in the calendarius repo.

They are not, however, fixed in production. `sneat-go/go.mod` pins
`github.com/sneat-co/calendarius/backend v0.6.5`. Until that pin moves, a schedule
built on priced happenings with participants would hit both bugs live.

## Behavior

### A lesson is a recurring happening

#### REQ: lesson-is-happening

A weekly lesson MUST be represented as a Calendarius happening of type `recurring` in
the school's Space, with a slot whose `repeats` is `weekly` and whose `weekdays`
carry the two-letter day codes. School Portal MUST NOT define a lesson, timetable or
schedule model of its own, and MUST NOT reintroduce a `schoolus` timetable endpoint.

#### REQ: participants-are-people

A lesson's teacher and students MUST be recorded as the happening's **participants**,
linked by contact id through Calendarius' generic linkage
(`POST /v0/happenings/add_participants`), so the same contactus records that power
[school-people](../school-people/README.md) are the ones on the lesson. Prices, where
set, MUST be the happening's own prices via `POST /v0/happenings/set_prices`.

### Reads come from Firestore, writes from the API

#### REQ: schedule-read-path

The Schedule surface MUST read happenings **directly from Firestore** — the
per-happening documents at `/spaces/{spaceID}/ext/calendarius/happenings/{id}` and/or
the denormalised recurring-brief map `recurringHappenings` on the module document at
`/spaces/{spaceID}/ext/calendarius` — member-gated by the deployed rules. It MUST NOT
add a server read endpoint. All mutations MUST go through the live
`/v0/happenings/*` API, which the rules require since they grant no client writes.

### The dead call goes

#### REQ: remove-dead-timetable

`getTimetable()` MUST be removed from `SchoolusService` and `ITimetableEntry`-based
timetable retrieval MUST be dropped from the consumed contract surface. No mock,
stub, fixture or fallback may stand in for the missing endpoint.

### Honest about what is not wired yet

#### REQ: honest-schedule-states

The Schedule surface MUST distinguish three states in its own words: a school with
**no lessons yet**, which is an empty state with the action that creates one; a
lesson with **no participants**, which says so rather than showing an empty roster;
and a lesson with **no price**, which shows no price rather than a zero. Where a
lesson cannot be linked to a Group (see Open Questions) the surface MUST NOT imply
such a link exists.

### Committed later: who may enrol, and whether it needs approval

#### REQ: enrolment-policy

**Not in v1.** Recorded here as a founder direction so it is designed once, in the
right place, rather than discovered as a schoolus special case.

A school administrator MUST eventually be able to mark a happening as **immediately
bookable** or as **needing confirmation**, and to constrain **who is eligible** to
enrol on it — a minimum age ("over ten"), a single-gender class, and constraints not
yet enumerated.

The shape this MUST take is a **product-neutral happening-enrolment-policy primitive**,
not a schoolus field:

- a `confirmationMode` of `instant` or `approval`;
- an **extensible list of eligibility constraints** rather than a fixed pair of
  age/gender fields, since the segment will produce more of them (a prerequisite level,
  a required instrument) and a closed enum would have to be reopened each time;
- **enforced server-side at enrolment**, never only in the UI — the same principle as
  Decision 0001: a screen that hides an option is not a rule;
- and **surfaced in the UI before booking**, so an ineligible person is told why rather
  than being refused after committing.

Two facts should shape it and are recorded so they are not rediscovered. **Bookius
already models a confirmation mode but does not enforce it** — `models4bookius`
defines `BookingConfirmationMode` with `automatic`, `manual` and `request`, and its own
doc comment says the non-automatic modes are "accepted and persisted … for forward
compatibility with an approval workflow, but CreateBooking treats every mode as
automatic in this MVP", which `facade4bookius/booking.go` confirms by admitting
"regardless of the BookingType's ConfirmationMode". So the field exists and the
behaviour does not: this is a known gap to close, not a new model to invent. And the
**eligibility inputs come from contactus** — `dob` and `gender` are already fields on a
contact, so age and gender constraints read the person record rather than duplicating
it, consistent with `school-people#REQ:contacts-via-contactus`.

This belongs to the queued shared enrolment/booking capability spec, alongside the room
rental capability the plan's Section B names. schoolus is a consumer of both, not the
owner of either.

## Acceptance Criteria

### AC: enrolment-policy-is-enforced-server-side (verifies REQ:enrolment-policy)

**Scenario:** an ineligible person cannot enrol, whatever the UI shows
**Given** a happening marked as needing confirmation and carrying a minimum-age constraint, and a person below that age
**When** an enrolment is attempted directly against the API, bypassing the interface
**Then** the server refuses it on the eligibility constraint, and an enrolment on an approval-mode happening is recorded as pending rather than confirmed; and in the interface the constraint is stated before the booking action, not after it.

### AC: weekly-lessons-render (verifies REQ:lesson-is-happening)

**Scenario:** the week shows the school's recurring lessons
**Given** a school Space with a recurring happening repeating weekly on `we` at 16:00
**When** the Schedule surface is opened
**Then** a Wednesday 16:00 entry appears on the weekly grid with the lesson's title, read from Calendarius data.

### AC: lesson-shows-teacher-and-students (verifies REQ:participants-are-people)

**Scenario:** a lesson names who is in it
**Given** a recurring lesson whose participants include a `teacher` contact and two `student` contacts
**When** the lesson is opened
**Then** all three are shown by name, resolved from their contactus contacts by id, and a lesson with no participants states that none have been added rather than rendering an empty list.

### AC: price-shown-when-set (verifies REQ:participants-are-people)

**Scenario:** a priced lesson shows its price, an unpriced one shows none
**Given** one recurring lesson with a price set and one without
**When** each is viewed
**Then** the first shows its amount and currency and the second shows no price at all — not a zero, not a placeholder.

### AC: schedule-reads-firestore-directly (verifies REQ:schedule-read-path)

**Scenario:** the schedule uses the platform read convention
**Given** a signed-in member of a school Space
**When** the Schedule surface loads
**Then** it reads Calendarius data directly from Firestore under `/spaces/{spaceID}/ext/calendarius/`, no new server read endpoint exists for it, and any change it makes is posted to a `/v0/happenings/*` endpoint.

### AC: no-mocked-timetable (verifies REQ:remove-dead-timetable)

**Scenario:** the unbacked endpoint is deleted, not faked
**Given** the shipped runtime library
**When** it is searched for timetable retrieval
**Then** `getTimetable()` and any call to `/v0/schoolus/timetable` are absent, and no mock or fixture supplies happening data in place of a real read.

## Architecture & Dependencies

- **Data location** — happenings at
  `/spaces/{spaceID}/ext/calendarius/happenings/{happeningID}`; the denormalised
  recurring brief map at `/spaces/{spaceID}/ext/calendarius` as
  `recurringHappenings: Record<string, ICalendarHappeningBrief>`.
- **Types** — `@sneat/extension-calendarius-contract`, already a dependency and
  resolved at **0.27.1** in `pnpm-lock.yaml`: `IHappeningBase`, `IHappeningSlot`,
  `IHappeningPrice`, `ICalendarHappeningBrief`, `ICalendariusSpaceDbo`,
  `WeekdayCode2`, `RecurringSlots.byWeekday`.
- **Live write endpoints** — `/v0/happenings/create_happening`, `add_slot`,
  `add_participants`, `remove_participants`, `set_prices`, `delete_prices`. Served on
  `api.sneat.cloud` because `sneat-go/pkg/sneatgaeapp/host_extensions.go` registers
  `calendariusext.Extension()` — note this is a **different registration list** from
  the `extraModules` slice in `sneat_main.go`, which is why calendarius appears absent
  at first glance.
- **Read services to mirror** — calendarius' own frontend reads Firestore through
  `CalendariusSpaceService extends SpaceModuleService<ICalendariusSpaceDbo>` and
  `HappeningService` over `ModuleSpaceItemService<IHappeningBrief, IHappeningDbo>`
  (`'calendarius', 'happenings'`). Same pattern, same path.
- **Grid component — reversed 2026-09-02 (plan task 10): reuse `CalendarComponent`,
  not a small grid.** The earlier "settled: build a small read-only grid" call here
  was wrong on the facts, not merely superseded. It compared
  `@sneat/extension-calendarius-ui`'s OWN package version (0.24.x) to
  `@sneat/extension-calendarius-contract`'s version (0.27.x) — two DIFFERENT
  packages, so the "0.24.x against a 0.27.x line" framing was never a real
  incompatibility — and it named `@sneat/extension-calendarius-runtime` as a 404,
  which was true when written and is not true of `@sneat/extension-calendarius`
  (the actual runtime package name) as of task 10. Verified via
  `npm view @sneat/extension-calendarius-ui@0.24.3 peerDependencies` and `pnpm why`:
  `-ui@0.24.3` peer-depends on `@sneat/extension-calendarius-contract ^0.27.0`,
  `@sneat/extension-contactus-contract 0.12.2`, `@sneat/extension-contactus-ui
  0.14.0` and Angular `>=22 <23` — every one already satisfied by this repo's pins —
  and every `@sneat/*` package resolved to exactly one copy after installing both
  packages, confirmed against the real production bundle (a real Chromium
  `prod-smoke.spec.ts` run: no `NG0201`, no `NG0xxx`, on the routes calendarius'
  `CalendarComponent` and its `new-happening`/`happening/:happeningID` pages serve).
  The routed `CalendarPageComponent` (day/week/recurrings/singles tabs, its own
  header, its own "new happening" toolbar button) is NOT reused — `WeeklySchedulePageComponent`
  mounts the SAME component sneat.app's `CalendarPageComponent` mounts for
  its week view (bare `CalendarComponent`, selector `sneat-calendar`, bound to
  `tab="week"`) inside its own school-branded shell, matching the "Data location" /
  "Read services to mirror" rows above exactly, just reading them through the
  published `CalendariusSpaceService` rather than a hand-rolled parallel reader.
- **Read services to reuse the shape of** — calendarius' own
  `CalendariusSpaceService` (`calendarius-space.service.ts`) already reads the module
  document and carries `recurringHappenings` with prices and participants; it is the
  pattern to mirror, and it is also the symbol the budget consumer uses. Reading it
  does not require the UI package.

## Not Doing

- **Attendance registers per lesson occurrence** — `mark_attendance` exists but keys
  off a `lessonID` that nothing in this design mints, since a Calendarius occurrence
  is not a schoolus lesson record. Bridging the two is a modelling decision, not a
  screen.
- **Clash detection** — Calendarius has no conflict detection at all (NoticeBoard's
  plan calls building it "the largest single piece of engineering"). A small academy's
  double-booking is caught by a human.
- **Rooms on a lesson** — no Assetus dependency; a room can be free text in the
  lesson's location if needed.
- **Per-participant pricing** — the backend has slot-level `perPerson`/`perAsset`
  terms, but they are **not exposed in the published TypeScript contract at all**, so
  consuming them would mean reading untyped raw fields. Out of scope.
- **Budget or revenue projection from lesson prices** — out of scope for v1 because it
  is a `sneat-apps` surface rather than a School Portal one, **not** because the
  mechanism is missing. An earlier draft of this Feature justified the deferral by
  claiming that "the `RecurringHappeningsFacade` contract deliberately carries neither
  prices nor participants" and that "`budgetus` is an empty skeleton". Both are false
  and the correction matters, because the founder has named a family budget showing a
  child's priced lessons as a wanted outcome. `RecurringHappeningsFacade` **does not
  exist as a symbol anywhere** — zero occurrences across `sneat-apps` and the
  calendarius frontend. The real symbol is `CalendariusSpaceService`
  (`calendarius/frontend/.../services/calendarius-space.service.ts`), and it **does**
  carry prices and participants, through exactly the `recurringHappenings` brief map
  this Feature reads. `budgetus` is wired on `sneat-apps` `main` already
  (`sneat-app-space.routes.ts` imports `provideBudgetus`; `space-routing.module.ts`
  mounts `budgetusRoutes`, pinned `@0.2.0`) — bound to a **demo** data source, which is
  a much weaker claim than "empty skeleton". And the consumer exists: **`sneat-apps`
  PR #3503**, "real Budget from priced happenings + asset renewals", open and not a
  draft, adds a data source that reads `recurringHappenings`, filters to priced items
  and resolves participants. When the family budget is built, that PR is the reuse
  path.

## Open Questions

- **How does a lesson relate to a Group?** This is the sharpest unknown in the plan.
  A Calendarius happening has generic participants; a Group is a set of contacts
  carrying a shared tag. Since [Decision 0002](../../../decisions/0002-groups-are-school-level-groupings.md)
  was reworked the two objects finally share a key — both are keyed by contact id — so
  the remaining options are narrower: put the Group's members on the happening as
  participants (still duplicates the roster and still drifts when it changes), or add a
  schoolus-side link record naming the Group's id on the lesson (a backend change). The
  third option the first draft listed — the happening living in the Group's own Space —
  is gone with the child Space. Until this is settled, the Schedule surface shows
  lessons and their participants without claiming any group relationship. **This
  blocks the group-aware part of the schedule, not the schedule itself.**
- **Is the deployed calendarius new enough?** `sneat-go` pins
  `calendarius/backend v0.6.5`; the participant and price fixes are `v0.6.14` and
  `v0.6.15`. Building against priced happenings with multiple participants before that
  pin moves means shipping onto two known live bugs. Moving the pin is a `sneat-go`
  PR — out of scope for this stream and therefore a **cross-repo coordination item**.
  It is also a **shared** blocker rather than this stream's externality: `sneat-apps`
  PR #3503 carries its own note that the brief-rewrite fix "must be DEPLOYED before
  prices are set again", so two independent streams are waiting on the same one-line
  change to `sneat-go/go.mod:77`. Worth escalating as a shared unblock rather than
  filing as a schoolus footnote.
- **What repairs the briefs that are already wrong?** This is the question the pin
  gate does not answer, and it is sharper than "do not declare the task done yet".
  Both bugs are present **at the pinned tag**, so they are not merely a risk to future
  writes: at `backend/v0.6.5`, `dal4calendarius/worker.go:83-90` writes only
  `HappeningBase` into `recurringHappenings.{id}`, silently dropping the brief's
  `related` map **every time prices are set**; and `happening_contact_add.go` reassigns
  rather than appends its `updates` slice, so a multi-participant call links only the
  last one. Any recurring happening whose price was set through the deployed backend
  therefore **already has a brief missing its participants**, and moving the pin fixes
  new writes without repairing old data. The surface must decide between a fallback
  read of the full happening document when a brief looks stripped — which is what
  `sneat-apps` PR #3503 does, documenting the identical bug in its own code comment —
  and a one-off backfill. Neither is chosen here; the question is recorded so the
  schedule is not built on the assumption that the read path is clean.
- **Does the schedule create lessons, or only read them?** Reading alone leaves the
  surface permanently empty, because nothing else in School Portal creates a
  happening — which would be honest but useless. Creating means adding calendarius
  write calls, which is within the convention (writes go through the API) but expands
  the task. The plan assumes create-and-read, and flags it for review.
- **Reuse calendarius' week component, or build a small read-only grid?** —
  **Closed the other way, plan task 10.** Reuse: `CalendarComponent`
  (`@sneat/extension-calendarius-ui`). The two new package dependencies' peer
  requirements are already satisfied by this repo's own pins, and a real Chromium
  prod-smoke run against the built bundle found no NG0201 / duplicate-instance
  regression. See the "Grid component" row above.

---
*This document follows the https://specscore.org/feature-specification*

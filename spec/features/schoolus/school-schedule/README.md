---
format: https://specscore.md/feature-specification
status: Draft
---

# Feature: school-schedule

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-schedule?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-schedule?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-schedule?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-schedule?op=request-change) |
**Status:** Draft
**Date:** 2026-09-02
**Owner:** alex
**Source Ideas:** —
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

## Acceptance Criteria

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
- **Possible component reuse** — calendarius ships `CalendarComponent` /
  `CalendarWeekComponent` and a routed `CalendarPageComponent`. They are largely
  space-type-agnostic but inject `CONTACTUS_SPACE_SERVICE` (which School Portal will
  have anyway) and special-case `spaceType === 'family'` for labels — a `company`
  Space falls back to a generic label, which is acceptable. Reuse requires adding
  `@sneat/extension-calendarius-ui` / `-runtime` as dependencies; **only the
  `-contract` package is currently declared**, so this is a real dependency decision
  rather than a free win.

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
- **Budget or revenue projection from lesson prices** — no such consumer exists
  anywhere in the fleet; `budgetus` is an empty skeleton and the
  `RecurringHappeningsFacade` contract deliberately carries neither prices nor
  participants. Building one is new work, not reuse.

## Open Questions

- **How does a lesson relate to a Group?** This is the sharpest unknown in the plan.
  A Calendarius happening has generic participants; a Group is a child Space. Options:
  put the Group's students on the happening as participants (duplicating the roster,
  and drifting when it changes); create the happening **in the Group's own Space** so
  the group is implied by location (clean, but scatters the school's lessons across
  child Spaces and complicates a school-wide week view); or add a schoolus-side link
  record (a backend change). Until this is settled, the Schedule surface shows
  lessons and their participants without claiming any group relationship. **This
  blocks the group-aware part of the schedule, not the schedule itself.**
- **Is the deployed calendarius new enough?** `sneat-go` pins
  `calendarius/backend v0.6.5`; the participant and price fixes are `v0.6.14` and
  `v0.6.15`. Building against priced happenings with multiple participants before that
  pin moves means shipping onto two known live bugs. Moving the pin is a `sneat-go`
  PR — out of scope for this stream and therefore a **cross-repo coordination item**.
- **Does the schedule create lessons, or only read them?** Reading alone leaves the
  surface permanently empty, because nothing else in School Portal creates a
  happening — which would be honest but useless. Creating means adding calendarius
  write calls, which is within the convention (writes go through the API) but expands
  the task. The plan assumes create-and-read, and flags it for review.
- **Reuse calendarius' week component, or build a small read-only grid?** Reuse buys
  a mature component at the cost of two new package dependencies on a bundle that
  already has an NG0201 duplicate-instance history and a prod-smoke gate protecting
  it.

---
*This document follows the https://specscore.md/feature-specification*

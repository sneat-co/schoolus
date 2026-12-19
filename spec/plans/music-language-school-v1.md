---
format: https://specscore.org/plan-specification
status: Blocked
---
# Plan: Music & language school v1

**Status:** Blocked
**Reconciled:** 2026-09-02
**Source:** none
**Date:** 2026-09-02
**Owner:** alex
**Supersedes:** —

> **Revised 2026-09-02 after an adversarial review, before any code was written.** The
> review rejected the plan as first written and named four blockers. Task 8 (Groups) is
> re-scoped onto a different mechanism and [Decision 0002](../decisions/0002-groups-are-school-level-groupings.md)
> is reworked with it; task 12 is split; two tasks are added, both of which turn a
> boundary that was prose into a test; and several factual claims — a package that does
> not exist, a symbol that does not exist, a consumer that does — are corrected in
> place. Where a correction removes something, the removal is recorded rather than
> quietly applied, because most of them are things a reader who knows `sneat-club`
> will propose again.

## Summary

How School Portal goes from a registration funnel attached to an empty page to a
usable admin product for a music or language school — the two named beachhead
segments — using almost nothing but mechanisms already running in production
elsewhere in the fleet.

The plan is deliberately lopsided. Twelve of the fifteen tasks need no founder input
and no repo outside this one; they are ports of `sneat-club` surfaces, consumption of
live platform endpoints, and two tests that turn a scope boundary into a build
failure. The remaining work is either blocked on a decision that only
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

**Then the people** (Tasks 5–7, plus 13 and 14), which is where the reuse is densest:
one component serving three routes, over contactus contracts the app already depends
on. Task 7 (staff invites) is separated from Tasks 5–6 because it is the one
people-surface that crosses the membership boundary. Task 14 makes that boundary
executable — a test, not a paragraph — because the boundary is the single thing most
likely to be got wrong by someone who has not read Decision 0001, and a verbatim port
of `sneat-club` drags learner invites along with it. Task 13 builds the add-a-person
flow, which two acceptance criteria promise ("offers the action that adds one") and
which no task previously built.

**Then the groups** (Task 8), which unlocks the segment's central noun. This is no
longer the plan's easiest task. It was written as a near-verbatim port of
`sneat-club`'s Teams; the review established that `sneat-club` contains only the
list-and-create half of what was being ported, and that the child-Space mechanism
underneath it is unreadable by a school's other staff and forks the student record.
Task 8 is re-scoped onto contact tags — see Task 8 and Decision 0002 — and is now
**M/L rather than M**, and the most likely thing to slip out of v1.

**Then the schedule** (Tasks 9–11), sequenced last among the build tasks because it is
the only one with an external dependency that is genuinely not ready. Task 9 removes
the dead `getTimetable()` call and can land immediately; Tasks 10–11 build the real
surface and are gated on the calendarius pin (see Task 10's note).

**Finally, prove it** (Tasks 12 and 15) by walking the whole thing in a production
bundle, which is the only gate that has historically caught this app's worst failure
mode. These were one task and are now two, because they are not the same size and do
not have the same dependencies: Task 12 extends the existing anonymous route walk and is
unblocked; Task 15 builds an authenticated, seeded e2e harness this repo has explicitly
deferred once already, and is large.

Two things are deliberately absent from the ordering. There is no "set up the data
model" task, because v1 adds no models. And there is no backend task at all: every
endpoint v1 calls is already deployed and registered.

## Section A — No founder input required

Tasks 1–9 (including 13 and 14) and 12 need no decision from anyone and touch only
this repo. They are the plan's spine and can start immediately. Task 15 needs no
founder input either, but it is large and depends on the surfaces existing first.

The earlier version of this line said "Tasks 1–9 and 12 … can start immediately" while
Task 12 declared `Depends-On: 1, 7, 8, 11` — and 11 depends on 10, which is gated on
the out-of-scope `sneat-go` pin. That was an internal contradiction: the plan's final
gate was transitively blocked by the one thing the plan said it would not do. Splitting
it resolves that — Task 12 genuinely can start immediately, and Task 15 carries the
dependencies honestly.

**A note on numbering.** Tasks 13, 14 and 15 are new and are numbered last because the
plan format requires task numbers to run 1..N in document order. They are **not**
sequenced last: 13 (add a person) belongs with Tasks 5–6, 14 (the staff-only guard)
belongs immediately after Task 7, and 15 is the final gate. The Approach section above
gives the intended order; the numbers give the file's.

## Section B — Committed-but-gated, or later, with reasons

A distinction this table now makes explicitly, because the first version blurred it and
the blur was strategically wrong. Some rows are **committed and sequenced behind one
piece of architecture**. Others are **not committed at all**. Reading the first kind as
the second is how a product talks itself out of the thing it is for.

| Deferred | Why it is not in v1 |
|---|---|
| **Parent portal / student portal** | **Committed, gated on the access-model design** — not "maybe never". The family window is a decided direction; what stands between it and this repo is one piece of architecture. The deployed rules are membership-wide, so an invited parent can read every child's records in the school. It needs either server-side role-scoped read endpoints (which `school-portal/school-portal-mvp` Open Question 1 recommends and this stream may not add) or a proven role-aware rules design. See [Decision 0001](../decisions/0001-school-people-are-contacts-not-members.md). |
| **Inviting students and parents** | Same gate — the invite claim path calls `AddUserID(uid)`, which is what grants the whole-space read. Note the platform is closer to this than Decision 0001's first draft assumed: `InviteDbo.MemberRole` already exists so that an invitee can be added "as a customer, never a member", and the remaining gap is that `claim_personal_invite.go` still calls `AddUserID` unconditionally. The mechanism is ~90% built, which makes this a sequencing item rather than an open research question. |
| **Messaging, announcements, documents** | No model, no endpoint, no screen anywhere in the composed slice. Genuinely unbuilt, not merely unwired. Landing claims removed in Task 1. |
| **Fees and invoicing** | Would compose `debtus`/`taxus`, neither of which is a dependency of this app, and it touches real money — an outward-facing decision, not an implementation one. |
| **Per-participant lesson pricing** | The backend has slot-level `perPerson`/`perAsset` terms but they are **absent from the published TypeScript contract**, so consuming them means reading untyped raw fields. Needs a contract release in `sneat-ext-contracts`. |
| **Revenue / budget projection from lesson prices** | A `sneat-apps` surface, not a School Portal one — that is the whole reason, and the earlier reason given here was wrong three ways. `RecurringHappeningsFacade` **does not exist** as a symbol anywhere in the fleet; the real one is `CalendariusSpaceService`, and it **does** carry prices and participants. `budgetus` is not an empty skeleton — `provideBudgetus` is wired on `sneat-apps` `main`, bound to a *demo* data source. And a real consumer exists: **`sneat-apps` PR #3503** ("real Budget from priced happenings + asset renewals", open, not a draft) reads exactly the `recurringHappenings` map this plan reads. Nothing in these tasks depends on it either way, but the family budget the founder named should be built on that PR rather than from scratch. |
| **Per-lesson attendance registers** | `mark_attendance` is live but keys off a `lessonID` that nothing mints — a Calendarius occurrence is not a schoolus lesson record. Bridging them is a modelling decision needing a backend change and a `sneat-go` pin move. |
| **Grades** | `record_grade` is live, but grades are a poor fit for the segment (a music school tracks progress, not marks) and the endpoint has the same `enrolmentID` dependency as attendance. |
| **Classes via `create_class` / `enrol_student`** | Blocked: `AcademicYearID` is a required validated field and nothing can create an academic year. See [Decision 0002](../decisions/0002-groups-are-school-level-groupings.md). |
| **Groups as child Spaces** | Rejected on the merits, not deferred — see [Decision 0002](../decisions/0002-groups-are-school-level-groupings.md). A child Space's `userIDs` is `[creator]` only and no endpoint adds a member to one, so every teacher except the creator would be denied the group's roster; and putting a student in a group Space forks their contact record, which is the one thing the family window cannot survive. |
| **Group descriptions, emoji, a teacher-of-record, and empty groups that persist** | All of these want a contact-group *document*, and contactus has no endpoint that creates one — `api4contactus/routes.go` registers ten routes and none touches groups, while `IContactBase.groupIDs` is a contract-only field absent from both the create- and update-contact request DTOs. Named as an upstream ask in Decision 0002. |
| **Rooms** | Would need an Assetus dependency to manage a list most schools of this size keep in their head. Revisit on demand — but see the row below, which changes what "revisit" means. **Since the OQ4 resolution this also has a named owner and a shape**: Task 19 and the platform Idea [`happening-asset-picker`](https://github.com/sneat-co/backstage/blob/main/spec/ideas/happening-asset-picker.md). Still not v1, and still not schoolus'. |
| **Renting rooms out** *(committed later — founder direction)* | A school should be able to rent out its rooms the same way a community centre does. This is **not** a schoolus feature to design: `communitycentrum` is already designing exactly this capability, and its shape is settled enough to name — a room is a venue sub-asset with capacity groups (cc decisions [0005](https://github.com/sneat-co/communitycentrum/blob/main/spec/decisions/0005-venue-is-an-asset.md) and [0001](https://github.com/sneat-co/communitycentrum/blob/main/spec/decisions/0001-capacity-on-asset-and-happening.md)), a booking is a calendarius happening (cc [0002](https://github.com/sneat-co/communitycentrum/blob/main/spec/decisions/0002-bookings-are-happenings.md)), and conflict detection is Task 12 of [`communitycentrum/spec/plans/venue-booking-journey.md`](https://github.com/sneat-co/communitycentrum/blob/main/spec/plans/venue-booking-journey.md) — the largest single piece of engineering in that plan, since calendarius has no conflict detection at all today. **The consequence for whoever builds it: schoolus is the second consumer, so under the reuse-first rule the capability MUST be built product-neutral and shared, not `communitycentrum`-local.** A second consumer arriving after a capability has been built into one product is how the fleet grows forks; arriving before it is built is the cheapest moment there will ever be to say so. No schoolus tasks follow from this row — it exists to be read by the venue-booking stream. |
| **Enrolment policy on a lesson — bookable now vs. needs approval, and who is eligible** *(committed later — founder direction)* | A school admin should be able to mark a happening as immediately bookable or as needing confirmation, and to limit who may enrol (a minimum age — "over ten"; a single-gender class). Specified as a forward requirement in [school-schedule](../features/schoolus/school-schedule/README.md) `REQ:enrolment-policy`, explicitly **not** in v1. Like room rental it belongs to the shared booking capability rather than to schoolus, and for the same reason: it is a happening-level policy, and schoolus is not its only consumer. |
| **Public, no-auth surfaces** (a public timetable, a bookable trial lesson) | Firestore rules are membership-gated, so any anonymous surface needs server-side reads that do not exist — the same wall NoticeBoard hit. Trial booking would additionally need `bookius`, whose endpoints are stubs. |
| **Persisting `schoolType`** | `ISchoolProfileDbo` carries it, but the backend aggregate holds only `Classes`, so the app cannot tell a music school from a language school. Small backend change + a `sneat-go` pin move; nothing in v1 branches on it. |
| **Moving the `sneat-go` calendarius pin (v0.6.5 → v0.6.15)** | **Resolved 2026-09-02 15:35Z** — production now pins `calendarius/backend v0.8.2` (⊇ v0.6.14/v0.6.15). This unblocked Task 10, which shipped reusing calendarius' own week view (see its note); Task 11 remains blocked, but on Open Question 4 alone now. |
| **New space types, new backend endpoints, new read endpoints** | Explicitly out of scope; v1 needs none. |

## Section C — Reuse ledger

| Capability | Reused mechanism | Gap | Who would close it |
|---|---|---|---|
| School tenancy | `company` Space + `schoolus` module marker; `/register` wizard live | None | — |
| Side menu + route coverage | `club-menu-items.ts` + `sneatclub-routing.spec.ts` route-coverage test | None — straight port | `schoolus` (this repo) |
| Space shell / menu outlet | `schoolus-space.routes.ts` already mounts the menu outlet | None | — |
| Teachers / Students / Parents | `ClubContactsPageComponent` + route `data` payloads; `CONTACTUS_SPACE_SERVICE` | None. `IContactBrief.roles` is free-form `string[]`, so `teacher`/`student`/`parent` need **no** upstream change | `schoolus` |
| Contact list / details / forms UI | `@sneat/extension-contactus-ui` (`contacts-list`, `contact-details`, `basic-contact-form`, `contact-role-badges`) | None — already a dependency at `^0.14.0` | — |
| Parent↔student relationship | **Confirmed present.** `RelatedAsParent` / `RelatedAsChild` (`get_related_contacts.go:15-16`), `WithRelatedAndIDs` on `ContactDbo`, `ParentContactBrief()`, the `FamilyMemberRelation` enum (`member-types.ts:19-29`) and a **shipped relationship form** in the contactus frontend | Two caveats, both load-bearing later: `GetRelatedContacts` is **single-space** so a relation cannot reach a family Space, and `RelatedAs` is a free-form string validated only for whitespace | `contactus` (traversal), `schoolus` (use it) |
| Adding a person (student / parent) | `POST /v0/contactus/create_contact` | **No blueprint.** `sneat-club` has no create-contact page at all and creates every person via `create_member` through the invite flow — the one call the learner path must not make | `schoolus` (new code, live endpoint) |
| Groups | Contact tags: the `roles` field of `create_contact` and `update_contact`'s `roles: {add, remove}` | The clean carriers are unwritable — no contact-group route exists, and `groupIDs` is absent from both request DTOs. So an empty Group cannot persist and a Group has no description | `contactus` (the upstream ask); `schoolus` (the tag convention) |
| Group ↔ lesson link | — | **Open** — but smaller than it was: a Group is now a set of contact ids and a happening's participants are contact ids, so the two objects share a key | Design decision; possibly `schoolus` |
| Staff invites | `contactus/create_member` + `invites/*` + shared `InviteMemberPageComponent` / `JoinSpacePageComponent` | None; join route must be `/join/company`, not `club` | `schoolus` |
| Weekly schedule data | Calendarius recurring happenings; Firestore read at `/spaces/{id}/ext/calendarius/`, via `CalendariusSpaceService` (`@sneat/extension-calendarius-ui`) | **Closed** — host now pins `v0.8.2` (⊇ v0.6.14/v0.6.15); task 10 | — |
| Lesson participants | `POST /v0/happenings/add_participants` | Role is the literal `"participant"` — no teacher/student distinction on the happening; must be resolved from the contact's own roles. **Confirmed in code 2026-09-02** and now sharper than "no typed role": the wire DTO has no role field at all, so it cannot be sent even by hand. Task 11 row (c) | `calendarius` — now **Task 16** |
| Creating a lesson | Calendarius' own `new-happening` route and the calendar's add buttons, mounted with `calendariusRoutes`; live in production, task 10 | **None.** Resolved by OQ4 — schoolus writes no lesson-creation surface. Recurrence works end to end; editing an existing happening is stubbed upstream (Task 11 row (a)) | `calendarius` (already built) |
| Lesson tags | — | `HappeningDbo` embeds `with.TagsField` but nothing can populate it: absent from the create payload type, from the contract, from every endpoint and from the UI. Task 11 row (b) | `calendarius` — **Task 17** |
| Inviting a student to a lesson | eventius' RSVP engine — deployed, attend-not-join, invitee by contact id | Cannot bind to an existing happening, and has no recurrence. Task 11 row (d) | `eventius` — **Task 18** |
| A room on a lesson | — | `related` would structurally accept an asset ref; no producer, no picker, no exported component, no conflict detection. Task 11 row (e) | `assetus` + `calendarius` — **Task 19** |
| Lesson price | `POST /v0/happenings/set_prices`; `IHappeningPrice` in the contract | Per-happening only. Per-slot `perPerson` exists in Go but **not in the TS contract** | `sneat-ext-contracts` |
| Weekly grid component | **Reused** — calendarius' `CalendarComponent` (`@sneat/extension-calendarius-ui@0.24.4`), the same component sneat.app mounts for its own week view; live in production, task 10 | None — the earlier "0.24.x vs 0.27.x" blocker compared the UI package's own version to the unrelated contract package's version; `-ui@0.24.4`'s peer deps are fully satisfied by this repo's pins (verified via `npm view` + `pnpm why`; 0.24.4 rather than 0.24.3 because 0.24.3 peer-pinned `@sneat/extension-contactus-ui` to the exact string `"0.14.0"`, fixed upstream at `calendarius#67`) | — |
| Landing honesty | `ServiceCard`'s existing `status` prop | None — the mechanism is already there | `schoolus` |
| Landing deploy | `cf-deploy` shared workflow on push to `main` | None | — |
| Prod-bundle safety | `prod-smoke.yml` + `prod-smoke.spec.ts` route walk | None — but every new route must be added to `ROUTES`, and note the walk is **anonymous**: it proves a route renders or redirects to `/login` without an `NG0xxx`, not that the surface works | `schoolus` |
| Authenticated e2e | — | **Nothing to reuse.** `apps/schoolus-app-e2e/src/smoke.spec.ts` says in as many words that the full test "needs an authenticated session + seeded space (deferred)" — and that file is run by **no workflow** at all (`frontend-ci` runs lint/test/build; `prod-smoke.yml` names only `prod-smoke.spec.ts`) | `schoolus` (Task 15) |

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
**Status:** complete
**Size:** S

Across **all four** landing pages — `index.astro`, `music-school-software.astro`,
`language-school-software.astro` and `tutoring-software.astro`:

- Flip **both** apex `status="live"` cards off live: "Messaging, documents & fees"
  (`index.astro:149`) **and** "Timetable & attendance" (`:141`). The second is the one
  a narrower fix leaves standing: attendance is deferred outright, the timetable is
  Tasks 10–11, and its line "Families and students see changes instantly" is a portal
  claim in disguise. Drop the messaging/documents/fees card rather than moving it to a
  roadmap — it is not committed. The timetable may be `status="soon"`, since it is.
- Remove the parent- and student-portal sections from **all four** pages
  (`index.astro:84-118`, and `:74-86` on each of the three segment pages), including
  phrasings that avoid the word "portal". Portals may be framed as coming soon, since
  they are committed and gated; nothing else on the page may be.
- Replace the subdomain claim in **all five** places: `index.astro:9` and `:48`, and
  `:21` on each of the music, language and tutoring pages — the tutoring one reads
  `your-centre.school-portal.app` and will not be found by searching for the apex
  wording.

Copy-only; ships to Cloudflare on merge. `tutoring-software.astro` was in the Feature's
Architecture section but in no requirement, criterion or task before this revision —
it is the page most likely to be missed.

### Task 2: School menu as data, with the route-coverage test

**Id:** task-2
**Verifies:** schoolus/school-navigation#ac:every-menu-item-routes
**Depends-On:** —
**Status:** complete
**Size:** S

Port `club-menu-items.ts` to a `schoolMenuItems` array (Teachers, Students, Parents,
Groups, Schedule), wire it into `schoolus-space-menu.component`, and port the
`'has a route for every side-menu item'` test. Routes may be placeholders at this
point; the test is the deliverable.

Do **not** port `clubMenuItemsFor(isChildSpace)`. Since Decision 0002 was reworked a
Group is not a Space, so there is no child Space for the menu to detect — the five
items are the five items everywhere. Assert that too, per
`school-navigation#ac:menu-has-no-child-space-variant`: it is one line, and it stops
the helper being reintroduced by the next person to read the blueprint.

### Task 3: Render the school menu

**Id:** task-3
**Verifies:** schoolus/school-navigation#ac:menu-shows-five-school-items
**Depends-On:** 2
**Status:** complete
**Size:** S

Render the five items with their icons and space-scoped links. Add every new route to
the `prod-smoke.spec.ts` `ROUTES` array under `/space/company/probe-school-id/…`.

The review asked for a check that a `team`-typed Space still renders the schoolus
shell, since Groups used to live at `/space/team/:spaceID`. **That check is superseded**
by the Decision 0002 rework: nothing in this app creates or routes to a `team` Space
any more, so a probe route for one would assert a surface the product does not have.
What replaces it here is the pair that does apply — every menu item resolves to a real
route (Task 2's test), and every route renders in a production bundle without an
`NG0xxx` (the `ROUTES` additions). Recorded rather than dropped, so the check is not
re-requested later.

### Task 4: School overview page

**Id:** task-4
**Verifies:** schoolus/school-navigation#ac:overview-replaces-placeholder
**Depends-On:** 3
**Status:** complete
**Size:** M

Replace the two-heading placeholder with a real overview: the school's title,
navigable cards into the five surfaces, and the below-`lg` menu card built from the
same array. No counts or summaries for capabilities that do not exist. No Group-Space
variant — see Task 3.

### Task 5: Wire contactus into the app

**Id:** task-5
**Verifies:** schoolus#ac:contacts-read-through-contract
**Depends-On:** —
**Status:** complete
**Size:** S

Add `provideContactus()` to the app bootstrap alongside `provideSchoolus()`, and make
the DI-regression guard construct under those providers — the missing-provider failure
it catches appears only when a real space route activates with both outlets rendering,
which is exactly how this app previously shipped an NG0201.

Two corrections since the first draft. The task previously claimed to verify
`school-people#ac:no-person-data-in-schoolus`, which it cannot: that criterion is about
what gets *written*, and this task writes no records. It is re-pointed at
`schoolus#ac:contacts-read-through-contract`, which is what wiring the contract token
actually establishes. And `apps/schoolus-app/src/app/space-route-di.spec.ts` **already
exists** in this repo — half the task is done, so what remains is the provider, not the
spec file.

### Task 6: Teachers, Students and Parents as one filtered component

**Id:** task-6
**Verifies:** schoolus/school-people#ac:three-routes-one-component
**Depends-On:** 5
**Status:** complete
**Size:** M

Port `ClubContactsPageComponent` as a school contacts page with an
`{title, emoji, roles, inviteRole?}` route-data payload, mounted at `teachers`,
`students` and `parents`. Reuse `@sneat/extension-contactus-ui` list components.
Actionable empty states. Add a person-details route. No invite affordance and no "not
joined yet" badge on Students or Parents.

**Role vocabulary — settled, do not re-open** (`school-people#REQ:role-strings`):

- **Write** `teacher`, `student`, `parent` — schoolus' own published `SchoolRole`, so
  no upstream change and no contract dependency.
- Teachers matches `teacher` plus `owner` / `administrator` / `principal`, so the
  founder appears in their own staff list.
- Students **additionally accepts `pupil` on read, and never writes it.** contactus'
  `MemberRoleEducation` is `administrator | principal | pupil | teacher`, so another
  product writing that vocabulary into a shared Space would leave its learners
  invisible to a `student`-only filter. One line plus one test; schoolus has no
  existing data, so there is no migration risk either way.
- **`guardian` is not used anywhere.** It occurs zero times in contactus, in Go and in
  TypeScript, despite the platform's role catalogue saying "parent/guardian". The role
  is `parent`; the *kind* of relation is contactus' `FamilyMemberRelation`.
- Filtering **must skip `group:`-prefixed roles**, which Task 8 uses for group
  membership. Test it (`school-people#ac:group-tags-excluded-from-people-surfaces`).

### Task 7: Staff invites and the join landing

**Id:** task-7
**Verifies:** schoolus/staff-invites#ac:teacher-invited-and-joins
**Depends-On:** 6
**Status:** complete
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

### Task 8: Groups as school-level contact tags

**Id:** task-8
**Verifies:** schoolus/school-groups#ac:group-membership-tags-one-contact
**Depends-On:** 6, 13
**Status:** complete
**Size:** M/L

> **Phase B, shipped.** Built once the role-write policy this task's design
> depends on reached its final shape in `sneat-core-modules` (v0.68.1:
> `ValidateSpaceMemberRoleWrite`, `AuthorityConferringSpaceMemberRoles`,
> `group:`-prefixed roles named by the policy's own doc comment as an
> ordinary, always-writable role). schoolus's own `sneat-core-modules` pin
> was bumped `v0.65.13 → v0.68.1` as part of this work — schoolus's backend
> does not itself call the role-write policy (Groups writes go through
> contactus, not schoolus's backend), so this had no functional bearing on
> the feature; it is a pin-hygiene move, done because it was asked for.
>
> **A second, more precise blocker surfaced during implementation, and was
> worked around rather than left to defer the task again.** The plan's
> "Platform endpoints (all confirmed registered)" note (Architecture section
> above) verified the Go backend only. The published TypeScript contract had
> not caught up to it: `@sneat/extension-contactus-contract`'s
> `IUpdateContactRequest` (checked at 0.12.7, latest on npm) carries no
> `roles` field, and `@sneat/extension-contactus`'s concrete
> `CONTACT_SERVICE.updateContact()` (checked at 0.14.8, also latest) calls
> `validateUpdateContactRequest(request)` before posting anything — which
> throws for a roles-only body, so the typed wrapper cannot make this write
> at all, however the request is typed on this end. `GroupMembershipService`
> (`libs/extensions/schoolus/ui/src/lib/services/group-membership.service.ts`)
> calls `contactus/update_contact` directly through `SneatApiService` instead
> — the same real, already-deployed contactus endpoint, bypassing only the
> incomplete client wrapper, not the backend. Precedent for this pattern
> is already in this repo: `SchoolusService`'s own handling of the dead
> `getTimetable()` route. See that file's header comment for the full
> evidence trail and the named upstream ask (add `roles` to
> `IUpdateContactRequest`, mirroring `dto4contactus.SetRolesRequest` — a
> `sneat-ext-contracts` change, out of this repo's reach, and sharper than
> Decision 0002's existing, vaguer "groupIDs isn't wired up" note).
>
> **Server-side authorization on that write is version-gated, not
> unconditional — corrected after adversarial review found the first cut of
> this note overclaimed it.** `facade4contactus.validateContactRoleWrite`
> (which gates the write through core-modules' `ValidateSpaceMemberRoleWrite`)
> was introduced in `contactus/backend v0.2.0`. Production runs `v0.1.14` as
> of this writing — three releases earlier, where that gate does not exist at
> all and `update_contact`'s roles path accepts any string from any space
> member with no check whatsoever. The Group write functions correctly in
> both eras (nothing rejects `group:<id>` either way), but "server-enforced"
> is only true from `v0.2.0` onward, once the pending batched
> contactus/backend pin bump ships. See `group-membership.service.ts`'s
> header comment and decision 0002's Observed Consequences for the full,
> version-qualified claim.
>
> **What shipped:** a Groups list with an empty state
> (`ac:groups-empty-state`); a create flow that takes a name and at least one
> EXISTING member before it commits (`ac:retry-does-not-duplicate`'s stable
> client-minted `groupID`, `ac:group-membership-tags-one-contact`); a Group
> page showing the roster and a link up to Groups, with an "add member" flow
> for existing contacts (`ac:group-page-shows-roster`); "Group" throughout
> the UI, the raw tag never rendered (`ac:ui-never-says-team-or-tag`); and a
> `group-name:<id>:<name>` tag paired with every `group:<id>` write, so a
> Group's display name survives without a group document
> (`school-groups#REQ:group-membership-is-a-tag`), with a documented,
> best-effort resolution when members would disagree (no write-timestamp
> exists on `IContactBrief` to make that exact, so this is honestly
> approximate rather than a hidden gap — see `school-groups.ts`).
>
> **Deliberately not built:** creating a BRAND NEW person as a Group's first
> member — the create flow only offers EXISTING contacts. The two-step path
> (add the person via Students/Teachers/Parents, then add them to a Group)
> covers this without growing the picker into a second create-contact form.
> Removing a member from a Group is also not built — no REQ or AC in the
> Feature asks for it in v1.

A Groups list with an empty state; a create flow that takes a Group name **and at least
one member** (a name alone does not persist — see below); a Group page showing the
roster and a link up to the school; and a redirect to the new Group on create. Group
membership is written as a `group:<groupID>` entry on the member's **one** contact,
via `create_contact`'s `roles` field or `update_contact`'s `roles: {add, remove}`.
"Group" everywhere in the UI; the raw tag never rendered.

> **Re-scoped. Read [Decision 0002](../decisions/0002-groups-are-school-level-groupings.md)
> before starting — this task no longer resembles its first draft.** It was "port
> `ChildSpacesService`, a one-field form, and the roster with the Group's `spaceID`".
> Three things killed that. A child Space's `userIDs` is `[creator]` only and **no
> endpoint adds a member to one**, so under the deployed rules every teacher except the
> group's creator is denied the roster. `sneat-club` has no team-detail route and no
> roster component, so two thirds of the "near-verbatim port" had no source. And making
> a student a contact *of the group Space* forks their record — a student in three
> groups becomes four contacts with no canonical id, which is precisely what the
> committed family window cannot be built on.
>
> **Also read this, because it is not in the review either.** The review's recommended
> replacements — a contactus contact-group document, or the contact's `groupIDs` field
> — were both checked and **neither has a write path**. `api4contactus/routes.go`
> registers ten routes and none creates or updates a contact group, and
> `ContactGroupService.getContactGroups()` returns hardcoded family defaults without
> reading Firestore at all. `IContactBase.groupIDs` exists in the TypeScript contract
> but is absent from both `CreateContactRequest` and `UpdateContactRequest`, with zero
> occurrences of `GroupIDs` in the contactus Go backend. The contact's `roles` array is
> the only field on a contact that a live endpoint will write, which is why the tag
> lives there and why it carries a reserved prefix.
>
> **Consequence to design around, not to discover:** because a Group exists only
> through its members, an empty Group cannot persist. Do not ship a one-field create
> form that appears to make a Group and then loses it on reload.

**If this does not come in small, it is the right thing to defer.** Everything else in
v1 stands without it; a school with a roster and a schedule is usable, and a school
with a half-built Groups surface is not. Deferring is a scheduling call, not a failure.

### Task 9: Delete the dead timetable call

**Id:** task-9
**Verifies:** schoolus/school-schedule#ac:no-mocked-timetable
**Depends-On:** —
**Status:** complete
**Size:** S

Remove `getTimetable()` from `SchoolusService` and the timetable-retrieval member from
the consumed `ISchoolusService` surface. It calls `GET /v0/schoolus/timetable`, which
`api4schoolus/routes.go` does not register and which returns 404 in production. Delete;
do not stub.

If removing the interface member from `@sneat/extension-schoolus-contract` forces a
release of that package, do the release **properly** — version, publish, and update
this repo's pin in the same change — rather than leaving the app pinned to a contract
whose shape no longer matches the code. It is the second place in this plan where a
task admits it may touch something outside this repo (the first is the calendarius
pin), and the honest handling is to say so in the PR rather than to widen the task
silently.

### Task 10: Weekly schedule read surface

**Id:** task-10
**Verifies:** schoolus/school-schedule#ac:weekly-lessons-render
**Depends-On:** 4, 9
**Status:** complete
**Size:** M

> **Shipped in PR #39, merged 2026-09-02.** `cf-deploy` ran on the merge to
> `main` (Frontend CI, Deploy landings + app, and Production-bundle smoke all
> green on `main`) — the week view and lesson creation described below are
> live in production.

Read the school's recurring happenings directly from Firestore — the
`recurringHappenings` brief map on `/spaces/{spaceID}/ext/calendarius` — and lay
them out on a weekly grid by weekday code. No schoolus-side empty state: relies
on calendarius' own per-weekday "Nothing scheduled yet" (see below).

**Reuses calendarius' OWN week view — reversed from the earlier "build a small
grid" call, which was wrong on the facts, not just superseded.** That call rested
on comparing `@sneat/extension-calendarius-ui`'s OWN package version (0.24.x) to
`@sneat/extension-calendarius-contract`'s version (0.27.x) — two DIFFERENT
packages — as if a mismatch between them meant an incompatibility; it does not.
It also claimed the runtime package (`@sneat/extension-calendarius`) does not
exist, which was true when written and is no longer true. Verified via
`npm view @sneat/extension-calendarius-ui@0.24.4 peerDependencies` and `pnpm why`
after installing both: the published `-ui@0.24.4` peer-depends on
`@sneat/extension-calendarius-contract ^0.27.0`, `@sneat/extension-contactus-contract
^0.12.2`, `@sneat/extension-contactus-ui ^0.14.0` and Angular `>=22 <23` — every
one already satisfied by this repo's own pins (`^0.27.1`, `^0.12.2`, `^0.14.0`,
Angular `22.1.3`). (0.24.3, taken first, peer-pinned `@sneat/extension-contactus-ui`
to the exact string `"0.14.0"` rather than a caret range — a real, if harmless,
peer-check finding an adversarial review caught; fixed upstream at
`calendarius#67` and released as 0.24.4, which this task now pins instead of
0.24.3.) The runtime package (`@sneat/extension-calendarius`) is also published
at a matching 0.24.4. `pnpm why`/`pnpm ls` confirm every `@sneat/*` package
resolves to exactly **one** version after adding both — no duplicate-instance /
NG0201 risk from this change — and that was independently confirmed against the
REAL production bundle: `nx build schoolus-app` + `node tools/spa-server.mjs` +
a real Chromium `playwright test prod-smoke.spec.ts` run against it renders all
27 anonymous routes, including the new calendarius ones, without an `NG0xxx`.
**Precisely:** the repo's own `prod-smoke.yml` runs **Chromium only**
(`--project=chromium`); WebKit/Firefox/mobile projects exist in
`playwright.config.ts` but nothing in CI runs them, so that gap is real and
unaddressed by this task, not merely "couldn't run in this sandbox".

Mounted as `WeeklySchedulePageComponent` (own file,
`libs/extensions/schoolus/ui/src/lib/pages/schedule/`) — a thin school-branded
shell (back button, title) embedding calendarius' `CalendarComponent` (selector
`sneat-calendar`, the SAME component sneat.app's own `CalendarPageComponent`
mounts for its week view), bound to `tab="week"`. No custom grid, no custom
Firestore-reading service, and — after an adversarial review's SHOULD-FIX —
**no schoolus-side empty-state banner either**: an earlier draft of this task
added one (a second, independent `CalendariusSpaceService` instance and a pure
`hasNoRecurringLessons()` helper, purely to render "No lessons yet"), which
duplicated calendarius' own per-weekday empty state ("Nothing scheduled yet for
Monday.") at the cost of a second live Firestore listener on the same document
— and, found in review, could show its "No lessons yet" banner while the real
grid below was still loading, which is actively misleading. Deleted; the
platform's own `CalendariusSpaceService` (from `@sneat/extension-calendarius-ui`)
is read only by `CalendarComponent` itself now — the earlier draft's "mirror
`CalendariusSpaceService`'s read shape" was already the right instinct; the
fuller correction is taking the UI package itself and reading nothing twice.

**`CalendarComponent` requires `SCHEDULE_NAV_SERVICE` unconditionally** —
`CalendarWeekdayComponent` / `CalendarAddButtonsComponent` / `CalendarDayComponent`
(rendered inside the week view) call `inject(SCHEDULE_NAV_SERVICE)` with no
`{ optional: true }`, so omitting it is a `NullInjectorError`, not a degraded
UI. `provideCalendarius()` (from `@sneat/extension-calendarius`) is added to
the school space route (`schoolus-space.routes.ts`), mirroring exactly how
`sneat-apps` wires it on its OWN space route ("Extension implementations
belong to the space route, never app bootstrap" — that file's own words). Its
`new-happening` and `happening/:happeningID` routes are mounted alongside
`schedule` (filtered out of `calendariusRoutes`; calendarius' own `calendar`
**page** — `CalendarPageComponent` — is not reused, since `schedule` is this
app's entry point) — without them, the week view's own "+" button and a tap on
a lesson are dead links (`NG04002`).

**MERGE-BLOCKING finding from adversarial review, fixed in this task: the
`calendar` PATH still had to be mounted, even though the PAGE is not reused.**
`HappeningFormComponent`'s post-create navigation falls back to
`navigateBackToSpacePage(space, 'calendar')` whenever `RoutingState.hasHistory()`
is false — true on any full page load straight onto `new-happening` (a
bookmark, a refresh, a shared link, a PWA relaunch), not merely a rare edge.
The first cut of this task filtered `calendar` out of `calendariusRoutes`
entirely, which review proved dead-ends on `NG04002` in a real Chromium run
against the built bundle: the lesson **is created**, the screen does not move,
the error reaches only the console, and the operator's likely next move —
pressing "Create" again — duplicates it. Fixed with a same-file redirect,
`{ path: 'calendar', redirectTo: 'schedule', pathMatch: 'full' }`, added to the
routing spec and to `prod-smoke.spec.ts`'s `ROUTES`, and to a real-app-shell
test asserting the redirect actually resolves (`space-route-di.spec.ts`).

**The mounted `happening/:happeningID` page is NOT read-only, and that is
intended, not an oversight.** Review found calendarius' own generic
`HappeningPageComponent` — reused verbatim here — ships `EDIT`, `CANCEL &
ARCHIVE` and `DELETE`, all wired to real endpoints
(`happenings/delete_happening` and friends). Per founder direction, schoolus
does not hide or stub calendarius' native admin actions: School Portal is
admin-first, and a school owner who taps into a lesson from the week grid gets
the same toolbar sneat.app gives any calendarius consumer. **"Read-only" is
Task 11's own future scope** — a *schoolus-built* lesson-detail surface
resolving participants and price to contactus names — not a property of what
this task mounts. See Task 11's note, corrected to say the same thing.

**Creation = calendarius' own add-happening buttons, mounted as-is.** The "+"
on each weekday, and the generic `NewHappeningPageComponent` it navigates to,
are calendarius' unmodified pages, reused wholesale. This is also,
independently, Open Question 4's own answer (resolved by the founder the same
day, in a parallel change — see OQ4's note): the Schedule only reads, and
lessons are created entirely through calendarius' own flow, which arrives
*with* the week view. Nothing here is schoolus-specific creation UX,
validation, or Group/enrolment-policy wiring.

**Open Question 5 (brief repair) — narrowed, not the gate it looked like it
would be.** The custom brief-reading service and fallback this task originally
built (mirroring `sneat-apps` PR #3503's stripped-brief read of the full
happening document) was dropped along with the custom grid: `CalendarComponent`
reads through calendarius' own services directly, and — inferred from reading
`calendar-weekday.component.html` (renders from `day.slots`/`title`; a
happening's `related` map is consumed only by the contact **filter**,
`calendar.component.ts`, not by rendering a day's slots) — **week-view
rendering does not depend on a brief's `related` map at all**, only on
`title`/`slots`/`status`, none of which the pre-fix pin ever stripped. A brief
stripped of `related` (because it was priced before the calendarius `v0.6.14`
fix) therefore still renders correctly in the week grid; it only loses
participant/price detail, which is squarely Task 11's concern, not this one's.
(An earlier draft of this task had a pure-function test asserting this; it was
deleted along with the empty-state banner it supported, per the SHOULD-FIX
above — so this claim is now a documented inference from calendarius' own
source, not a schoolus test result. Recorded here so the citation stays
honest.) OQ5's actual question — fallback read vs. one-off backfill for
stripped briefs — stays open, narrowed to Task 11 whenever it is picked up.
See OQ5's own note.

**The `sneat-go` calendarius pin has moved.** Production now pins
`calendarius/backend v0.8.2` (deployed 2026-09-02 15:35Z), which is `⊇
v0.6.14`/`v0.6.15` — the participant/price fixes the earlier "Gated" note here
was waiting on. That gate is resolved, and — independently, per OQ4's own
resolution — Task 11 is `planning`, not blocked: what it still needs to build
is its own schoolus-specific lesson-detail surface (participants and price
resolved to contactus names), since this task deliberately leaves lesson
detail to calendarius' generic (and fully-powered, not read-only) page. See
Task 11's note.

Verified: `weekly-schedule.logic.spec.ts` (pure `hasNoRecurringLessons`, no DI
— empty map, populated map, and a stripped-brief case all pass);
`schoolus-routing.spec.ts` (schedule / new-happening / happening routes
registered, staff-only boundary and Group-vocabulary suites still green);
`space-route-di.spec.ts` (the real app shell with the real
`provideCalendarius()` and the real `CalendarComponent` construct and render
without a DI error; the add-happening URL shape resolves to a registered
route, not `NG04002`); the real production bundle's Chromium prod-smoke walk
(26/26 green, including both new calendarius routes). **Not** verified here: a
real recurring happening actually rendering at its correct weekday/time
against **live, seeded** Firestore data — that is Task 15's authenticated,
seeded e2e harness, which this task does not build.

### Task 11: Lesson detail — participants and price

**Id:** task-11
**Verifies:** schoolus/school-schedule#ac:lesson-shows-teacher-and-students
**Depends-On:** 10
**Status:** planning
**Size:** M

> **Reopened to `planning` by the Open Question 4 resolution (founder, 2026-09-02).**
> **This task's OWN build** is read-only: no create path, no edit form, no
> write call in schoolus code. That is not a property of lesson detail in
> general — Task 10 (shipped in PR #39, merged and live) mounts
> calendarius' own `happening/:happeningID` page **unmodified**, and that page
> is fully powered: EDIT, CANCEL & ARCHIVE and DELETE, wired to real endpoints.
> This task's read-only surface is a schoolus-branded *addition* —
> participants and price resolved to contactus names — not a restriction on
> what a school admin can already do via calendarius' generic page today. The
> task is still sequenced behind Task 10, whose own `sneat-go` calendarius-pin
> gate is resolved (production pins `v0.8.2`, ⊇ v0.6.14/v0.6.15; see Task 10's
> note). What remains for this task is building that schoolus-specific
> surface.

Open a lesson to show its participants resolved to contactus names by id, and its
price when one is set — and nothing where one is not.

**Scope, now that OQ4 is closed:**

- **Read-only.** No `create_happening`, no `add_slot`, no `add_participants`, no
  `set_prices` call in schoolus code. The lesson-detail surface is a *view*.
- **Teacher and students are resolved, not stored.** A happening's participants are
  contact ids in its `related` map under `contactus`/`contacts`. Which of them is the
  teacher is **not** on the happening — see row (c) of the table below — so it is
  resolved from each contact's own `IContactBrief.roles`, exactly as
  [Task 6](#task-6-teachers-students-and-parents-as-one-filtered-component) filters the
  people surfaces, and with the same `pupil`-on-read tolerance. Section C's reuse
  ledger already recorded this ("Role is the literal `participant` … must be resolved
  from the contact's own roles"); it is now confirmed in code and is Task 16's
  upstream ask.
- **Price shown when set, nothing when not** — `IHappeningPrice` off the happening.
- **The entry point to editing is calendarius', not ours.** Where the surface offers
  "edit this lesson", it links to `happening/:happeningID`. It does not reimplement it.

#### What exists today

Checked against code on 2026-09-02, clause by clause against the founder's own
sentence: *"Admin can create recurring happenings that take place on Thursday 4pm, add
guitar tags, add teacher contact to the happening with teacher role. Should be able to
send invites to students for the lesson. We might want to extend with some specifics —
for example functionality to choose a room."* Two clauses hold; three do not. Every
"absent" row is a task below, filed against the repo that owns it.

| # | Clause | Verdict | Evidence |
|---|---|---|---|
| a | Create a **recurring** happening on a weekday at a time | **WORKS** | `calendariusRoutes` registers `calendar`, `new-happening` and `happening/:happeningID` (`calendarius/frontend/libs/extensions/calendarius/runtime/src/lib/calendarius-routing.ts:4-31`). `CalendarAddButtonsComponent` links into it as `new-happening?type=…&wd=…` (`.../ui/src/lib/components/calendar/components/calendar-add-buttons/calendar-add-buttons.component.ts:30-43`). The form carries a `recurring`/`single` segment and a "Create recurring happening" action (`.../components/happening-form/happening-form.component.html:3-15`, `:188`); the slot form offers `repeats='weekly'` with weekday checkboxes and pre-selects the weekday the button passed (`.../components/happening-slot-form/happening-slot-form.component.ts:176-197`, `:215-217`). Already mounted in production by `sneat-apps` (`libs/space/pages/src/lib/space/space-routing.module.ts:5`, `:120`). |
| b | Add **tags** ("guitar") to the happening | **MODEL-ONLY, and the model half is orphaned** — no path can populate it | The stored record **does** have the field: `HappeningDbo` embeds the shared `with.TagsField` (`calendarius/backend/dbo4calendarius/happening_dbo.go:24`) and validates it (`:48`), and that primitive is exactly the right shape — `Tags []string`, free-form (`strongo/strongoapp/with/with_tags.go:8-10`), so "guitar" would fit. It is unreachable from every direction. **The create payload cannot carry it:** `CreateHappeningRequest.Happening` is a `*HappeningBrief` (`dto4calendarius/create_happening.go:14`), and `HappeningBrief` embeds only `HappeningBase` + `WithRelated` — **not** `TagsField` (`dbo4calendarius/happening_brief.go:5-9`). **No code ever writes it:** `Tags` appears exactly twice in the whole backend, both on `happening_dbo.go` above; there is no `set_tags` route in `api4calendarius/routes.go`. **The TypeScript contract does not know it exists:** `IHappeningBase` has no `tags` (contract 0.27.0, `sneat-extension-calendarius-contract.d.ts:40-57`). **No UI edits it:** zero `tags` occurrences in `frontend/libs/extensions/calendarius/{ui,runtime}/src`. The other candidate carriers are **closed enums** that cannot hold "guitar" anyway — `Level = 'beginners'\|'intermediate'\|'advanced'` (`.d.ts:107`), `ActivityType = 'appointment'\|'school'\|'lesson'\|'todo'` (`.d.ts:9`) — and the free-form `ext` blob (`.d.ts:50-56`) is per-extension private data, not a shared filterable tag. **Not to be confused with contact tags** — schoolus' own Groups (Task 8) tag a *contact* via `roles`; contactus' `ContactDbo` embeds the same `with.TagsField` (`contactus/backend/dbo4contactus/contact_dbo.go:23`) and is just as unwired. Different record, same orphan. |
| c | Add a contact **with a `teacher` role** | **ABSENT** — and not merely "no picker" | The wire DTO has no role field at all: `HappeningContactsRequest` carries `Contacts []dbo4linkage.ShortSpaceModuleItemRef` (`calendarius/backend/dto4calendarius/happening_contacts_request.go:10-13`), so a caller cannot send one even by hand. Both facade call sites hardcode the literal: `RolesOfItem: []string{"participant"}` (`backend/facade4calendarius/happening_contact_add.go:76-90`, `:137-145`), and the frontend mirrors it (`ui/src/lib/components/happening-participants/happening-participants.component.ts:149`, `addRelatedItem(..., { participant: {…} })`). The **primitive underneath is capable** — `dbo4linkage.RelatedItem.RolesOfItem`/`RolesToItem` take arbitrary role keys, validated only for non-emptiness (`sneat-core-modules/linkage/dbo4linkage/with_related.go:96-100`, `:124-133`), and contactus already uses it for `parent`/`child`/`spouse`. `IHappeningParticipant { roles?: string[] }` exists in the published contract (`.d.ts:21-23`) with **zero references anywhere** — an aspirational type. Supplying a role in a raw `create_happening` `related` map is not a supported path and is now provenance-gated besides (`calendarius` `2958030`, `ValidateCallerSuppliedRelatedRefs`). |
| d | Send **invites to students** for the lesson | **The right engine exists, in the wrong shape — nothing invites a student to a lesson today** | eventius has a real, deployed RSVP engine: `POST …/events/{eventID}/invitations`, invitee-link minting, and a **public, token-gated, anonymous-allowed** `POST /v0/api4eventius/rsvp/{token}` (`eventius/backend/eventius/handlers.go:112-139`), wired into production by `sneat-go/pkg/modules/eventius/module.go:97-123`. `Invitation` names the invitee **by `ContactID`** (`eventius/backend/eventius/invitation.go:24-31`) — the very contactus record schoolus already holds. **It is attend-not-join: it never calls `AddUserID`**, so unlike an invitus personal invite it does *not* hit [Decision 0001](../decisions/0001-school-people-are-contacts-not-members.md)'s privacy wall. Two things block it: an eventius event **creates its own** backing happening and there is no port to bind one to an *existing* happening (`eventius/backend/eventius/ports.go:29-34`), and `HappeningSpec` carries a single `Start` with no recurrence (`ports.go:12-27`), so a weekly lesson has no event to invite to. calendarius' frontend has zero invite/RSVP code. The unification that would join them — `sneat-specs` decision 0001 — is status **In Review** and unbuilt: `dbo4invitus.InviteDbo.TargetType` admits `""`, `tracker`, `user`, `commitment`, and no `happening`. |
| e | Choose a **room** (asset picker) | **MODEL-ONLY, and unwired end to end** | A slot carries free-text `Locations []Location{Type,Title}` (`calendarius/backend/dbo4calendarius/slot.go:17`, `:51-54`); TS `SlotLocation` is `{title?, address?}` (`.d.ts:74-77`), and the room field's UI is **commented out** (`ui/.../happening-slot-form/happening-slot-form.component.html:270`, `:276`). The generic `related` map is structurally able to hold `["assetus"]["assets"][assetID]` — `HappeningDbo` embeds `WithRelatedAndIDs` (`happening_dbo.go:26`), the slot embeds `WithRelated` (`slot.go:15`), and validation enforces no key whitelist — and the doc comments on `HappeningKindAvailability` / `HappeningKindBooking` name exactly this design (`backend/dbo4calendarius/happening.go:45-53`). But **no producer exists**: zero `assetus` references in `calendarius/backend`, and no assetus dependency in its `go.mod`. See Task 19 and the backstage Idea it points at. |

**Two caveats on row (a), found while checking it, that this task must not paper over.**
Creating a recurring happening works; **editing one does not** —
`HappeningFormComponent.submit()` reads, in full, `if (this.$happening()?.id) {
alert('editing existing happening is not implemented yet') }`
(`ui/.../happening-form/happening-form.component.ts:336-343`). And after a successful
create the user is navigated back to the **calendar list**, not to the new happening
(`:388-401`), against this repo's own `AGENTS.md` rule. Neither is schoolus' to fix, and
neither blocks this task — adding participants to an *existing* happening goes through
`HappeningParticipantsComponent` on the happening page, not through the form's
`submit()`, so it is unaffected — but the lesson-detail surface must not offer an
"edit lesson" affordance that lands on an `alert()`. Link to
`happening/:happeningID` and let that page present whatever it actually supports.

**What this table changes about v1.** Nothing in Tasks 1–15. Rows (b), (c), (d) and (e)
are all *upstream* absences: not one of them is schoolus code, and not one of them
blocks a read-only lesson-detail surface. Row (c) is the only one this task must design
around, and it already has an answer — resolve the teacher from the contact's roles.

> **No longer gated on Task 10 or the pin.** Task 10 (PR #39, merged and live)
> resolves the `sneat-go` calendarius pin dependency: production already pins
> `calendarius/backend v0.8.2` (⊇ v0.6.14/v0.6.15). Open Question 5 (what repairs briefs
> stripped of `related` under the old pin) is also narrowed by that task to
> exactly this task's problem, not a shared dependency blocker — week-view
> rendering never needed `related`, but resolving participants/price here
> does. This task is `planning`, ready to
> be picked up on its own merits.

### Task 12: Extend the anonymous route walk

**Id:** task-12
**Verifies:** schoolus/school-navigation#ac:routes-render-in-production-bundle
**Depends-On:** 3
**Status:** complete
**Size:** S

Extend `prod-smoke.spec.ts`'s `ROUTES` array to cover every v1 route including
`join/company` and the group and person details routes, and keep it extended as later
tasks add routes. This is the gate that catches the duplicate-`@sneat/ui` NG0201 class
of failure, which unit tests do not, because it runs against the built artifact.

Be precise about what it proves: the walk is **anonymous**, against
`/space/company/probe-school-id`, so for a guarded route it proves the route resolves
and redirects to `/login` without an `NG0xxx` — not that the surface works. That is
still the highest-value gate this repo has, and it is worth exactly what it is worth.

### Task 13: Add a person

**Id:** task-13
**Verifies:** schoolus/school-people#ac:creating-a-learner-uses-create-contact
**Depends-On:** 6
**Status:** complete
**Size:** M

Build the add-a-person flow the people surfaces promise and no task previously built:
an action in each surface's header and in its empty state, a form, a
`POST /v0/contactus/create_contact` carrying the surface's role, and a redirect to the
new person's details page using the returned contact id.

**This is new code, not a port.** `sneat-club` has no create-contact page at all — it
creates every person through `MemberInvitesService.invitePersonToSpace()`, which posts
to `contactus/create_member`. Calling that here for a student or a parent would be the
privacy defect Decision 0001 exists to prevent: `create_member` force-appends the
platform `member` role, and the invite claim then writes the person's uid into
`space.userIDs`. Students and parents go through `create_contact`. Only Task 7's staff
path uses `create_member`.

Two acceptance criteria — `school-people#ac:empty-state-is-actionable` and
`school-groups#ac:group-page-shows-roster` — both promise "the action that adds one",
and until this task neither had anything behind it.

### Task 14: Make the staff-only boundary a test

**Id:** task-14
**Verifies:** schoolus#ac:staff-only-guard-is-a-test
**Depends-On:** 7
**Status:** complete
**Size:** S

A guard whose deliverable is an executable check, not a screen:

1. Walk the app's route tables and assert that **no route `data` carries `inviteRole`
   of `student` or `parent`** — failing with the offending path named.
2. Assert that the learner-creation path calls `contactus/create_contact` and **never**
   `contactus/create_member`.

The reason this is a task rather than a review note: the tree defines 32 acceptance
criteria and the original twelve tasks referenced eleven of them, leaving **all four
umbrella criteria unverified**, including `schoolus#ac:no-parent-or-student-access`,
plus `staff-invites#ac:no-invite-for-student-or-parent` and
`school-people#ac:learners-have-no-invite-affordance`. The product's single
load-bearing scope decision rested entirely on prose. And the risk is concrete rather
than theoretical: the blueprint being ported sets `inviteRole` for **players and
parents**, so a faithful port drags learner invites in with it.

### Task 15: An authenticated end-to-end harness

**Id:** task-15
**Verifies:** schoolus#ac:admin-journey-walks-end-to-end
**Depends-On:** 1, 7, 8, 11, 12, 13
**Status:** blocked
**Size:** L

Build the authenticated, seeded e2e this repo has already deferred once, and then walk
the admin journey with it — register, invite a teacher, add a student, create a group
with that student in it, see the week — asserting the mechanism at each step rather
than that a screen rendered.

This was the second half of a single task sized M. It is not M, and the repo says so in
its own words: `apps/schoolus-app-e2e/src/smoke.spec.ts:4-5` records that the full test
"needs an authenticated session + seeded space (deferred)". Building that harness — a
test identity, a seeded Space, and teardown — is the task; the journey is what it
enables. Splitting it also removes a contradiction, since the old Task 12 was the
plan's final gate while transitively depending on the out-of-scope `sneat-go` pin.

While here, note **`smoke.spec.ts` is run by no workflow at all**: `frontend-ci` runs
lint, test and build, and `prod-smoke.yml` names only `prod-smoke.spec.ts`. A harness
nothing runs is not a gate, so this task must wire whatever it builds into CI.

The admin journey had no acceptance criterion anywhere in the tree — the old Task 12
declared it verified `school-navigation#ac:menu-shows-five-school-items`, which Task 3
already verifies. `schoolus#ac:admin-journey-walks-end-to-end` was added for it.

### Cross-repo follow-ups from the Open Question 4 resolution (Tasks 16–19)

Tasks 16–19 are **not schoolus work and not v1 work.** Each is a gap that Task 11's
*What exists today* table proved absent, in a capability schoolus **consumes** and does
not own. They are numbered into this plan because the plan format requires task numbers
to run 1..N in document order and because this is where the evidence for them lives —
but each names the repo that must land it, and none of them blocks Tasks 1–15.

They are recorded here rather than opened as tasks in their target repos for a reason
worth stating: **`calendarius` has no `spec/` tree at all**, and neither does `invitus`
(which is not a repo — it is a module inside `sneat-core-modules`). Filing a task in
those repos would mean standing up a spec tree first, which is a bigger decision than
this change should take unasked. `eventius` and `assetus` both have plans of their own,
and Tasks 18 and 19 should be carried into them by whoever picks them up.

All four are **`planning`**, and all four state what they are blocked on. Two of them —
16 and 17 — are the smallest useful things in this list and would each close a clause
of the founder's sentence outright.

### Task 16: A typed role on a happening participant

**Id:** task-16
**Repo:** `sneat-co/calendarius` (backend + frontend)
**Verifies:** —
**Depends-On:** —
**Status:** planning
**Blocked-On:** nothing technical. Needs an owner in `calendarius`, and a decision on
whether the role vocabulary is open (free-form, like `IContactBrief.roles`) or closed.
**Size:** S/M

Let a caller say *which* role a contact holds on a happening, instead of the hardcoded
literal `"participant"`. This is the single highest-value row in Task 11's table: it is
the one the founder named explicitly ("add teacher contact to the happening with teacher
role"), the one this plan's Section C reuse ledger already predicted, and the one whose
absence forces every consumer to re-derive the teacher from the contact's own roles —
which is wrong the moment a person is a teacher of one lesson and a student of another.
That case is not hypothetical in a music school; adult learners who also teach are
ordinary.

The primitive underneath already supports it (`dbo4linkage.RelatedItem.RolesOfItem`
takes arbitrary role keys, validated only for non-emptiness), so this is plumbing, not
modelling.

**Acceptance criteria:**

- **AC:role-travels-on-the-wire** — `HappeningContactsRequest` carries an optional role
  per contact; a request adding a contact with role `teacher` results in a `related`
  entry whose `rolesOfItem` contains `teacher`, read back from the stored happening.
- **AC:absent-role-still-means-participant** — a request that sends no role produces
  exactly today's `participant` entry, byte for byte. No existing caller changes
  behaviour, and no migration of existing happenings is required.
- **AC:role-is-authorized-like-the-ref-is** — a supplied role goes through the same
  provenance path as the contact ref itself (`ValidateCallerSuppliedRelatedRefs`,
  calendarius `2958030`), so this does not reopen the cross-space hole that commit
  closed.
- **AC:ui-can-pick-one** — the happening-participants "add participant" flow offers the
  role, and the happening page shows each participant's role. A consumer that does not
  set one sees no new UI noise.
- **AC:contract-carries-it** — the published TypeScript contract exposes the field, so
  a consumer does not have to post untyped raw bodies to use it. (Note `IHappeningParticipant
  { roles?: string[] }` already exists in the contract with zero references — decide
  whether to adopt or delete that type rather than leaving a third shape.)

### Task 17: Tags on a happening, reachable end to end

**Id:** task-17
**Repo:** `sneat-co/calendarius` (backend + contract + frontend)
**Verifies:** —
**Depends-On:** —
**Status:** planning
**Blocked-On:** nothing technical; needs a `sneat-ext-contracts` release for the
contract half, and an owner in `calendarius`.
**Size:** S

Make the `tags` field that **already exists on the stored happening** actually
reachable. Per Task 11's row (b) this is not a new model: `HappeningDbo` embeds
`with.TagsField` and validates it. What is missing is every path to it — the create
payload type omits it, no endpoint writes it, the TypeScript contract does not declare
it, and no UI edits it.

This is the cheapest of the four and it closes the founder's "add guitar tags" clause. A
school tagging lessons `guitar`, `piano`, `beginner-group` is the same motion NoticeBoard
and GameTable will want for filtering a busy diary, so the tag belongs on the happening,
not in a schoolus-side overlay.

**Acceptance criteria:**

- **AC:tags-survive-a-create** — a `create_happening` request carrying
  `tags: ["guitar"]` produces a stored happening whose `tags` read back as `["guitar"]`.
  Today the field is silently dropped, because `HappeningBrief` does not embed
  `TagsField`.
- **AC:tags-are-editable-after-create** — tags can be changed on an existing happening
  without recreating it, through a real endpoint (not a raw field write from the
  client, which the Firestore rules forbid anyway).
- **AC:tags-are-in-the-contract** — `IHappeningBase` (or brief) declares `tags`, so a
  consumer reads them typed rather than as an untyped raw field.
- **AC:tags-are-editable-in-the-ui** — the happening form and happening page let a user
  add and remove a tag, and a happening with no tags shows no empty tag row.
- **AC:no-second-tag-mechanism** — the implementation uses the existing
  `with.TagsField`, and does not introduce a parallel tag list on the brief, in `ext`,
  or on the slot.

### Task 18: Invite a student to a lesson without making them a member

**Id:** task-18
**Repo:** `sneat-co/eventius` (engine + the port), with `sneat-core-modules/invitus` if
the unified model is taken; `sneat-go` for the wiring
**Verifies:** —
**Depends-On:** 16 is helpful but not required
**Status:** planning
**Blocked-On:** a decision — extend eventius to bind an event to an **existing**
recurring happening, or build `sneat-specs` decision 0001's unified
`Target{type: "happening"}` model first. Decision 0001 is status **In Review** and
unbuilt; picking it up is a much larger piece of work than the first option.
**Size:** M (eventius-only) / L (via the unified model)

Give a school a way to say "these six students are invited to Thursday's guitar lesson"
that does **not** make them members of the school Space.

**Why this is worth doing rather than deferring: the hard part is already solved, and
solved in the shape schoolus needs.** [Decision 0001](../decisions/0001-school-people-are-contacts-not-members.md)
rules out the invitus path because claiming a personal invite calls `AddUserID` and the
deployed rules then grant that uid read of the school's whole subtree. eventius' RSVP is
a different mechanism with the opposite property: its response endpoint is public,
token-gated and anonymous-allowed, it never touches `space.userIDs`, and its
`Invitation` names the invitee by `ContactID` — the same contactus record schoolus
already holds. That is **attend-not-join**, which is exactly the primitive Decision 0001
says the product needs and assumed did not exist. It is also already deployed.

Two concrete gaps, both in eventius, neither large:

1. **No binding to an existing happening.** `HappeningCreator` only *creates* the
   backing happening (`eventius/backend/eventius/ports.go:29-34`). A lesson already
   exists as a calendarius happening before anyone is invited, so eventius needs to
   accept a happening id rather than mint one.
2. **No recurrence.** `HappeningSpec` carries a single `Start` (`ports.go:12-27`), so a
   weekly lesson has no event today. Decide whether an invitation is to the *series* or
   to one occurrence — for a term enrolment it is the series, which is also what
   `RESERVATION-MODEL.md` §1.1 calls a term enrolment on a recurring happening.

**Acceptance criteria:**

- **AC:invite-binds-to-an-existing-happening** — an event can be created against an
  existing recurring happening's id, without eventius creating a second happening.
- **AC:invitee-never-becomes-a-member** — after a student is invited and responds, the
  school Space's `userIDs` is unchanged. Asserted as a test, not as prose — this is the
  criterion Decision 0001 exists to protect.
- **AC:invitation-names-a-contact** — the invitee is referenced by contactus contact id,
  and no name, email or phone is copied onto the invitation record.
- **AC:series-or-occurrence-is-explicit** — the model states which of the two an
  invitation targets, and a recurring lesson's invitation list is readable without
  enumerating occurrences.
- **AC:a-school-can-send-one** — there is a surface, somewhere, from which a school
  admin actually sends it. An engine with no door is not this task done.

> **Do not route this through invitus as it stands.** Its `InviteDbo.TargetType` admits
> `""`, `tracker`, `user` and `commitment` — there is no `happening` — and claiming a
> personal invite adds a uid to the Space. Both would have to change first, which is
> `sneat-specs` decision 0001's scope, not this task's.

### Task 19: A room on a happening — the generic asset picker

**Id:** task-19
**Repo:** `sneat-co/assetus` (the asset type and the reusable picker) +
`sneat-co/calendarius` (the reference on the happening and the field in the form)
**Verifies:** —
**Depends-On:** —
**Status:** planning
**Blocked-On:** the platform shape is settled in
[`backstage/RESERVATION-MODEL.md`](https://github.com/sneat-co/backstage/blob/main/RESERVATION-MODEL.md)
and cc decisions 0001/0002/0005, but **conflict detection does not exist anywhere in
calendarius** and is the largest single piece of the venue-booking work. The *picker*
does not have to wait for it; a room reference without conflict detection is still
useful and still honest, provided the UI does not claim the room is free.
**Size:** M for the picker and the reference; L if conflict detection is in scope

The founder's own framing: *"functionality to choose a room (generic asset picker with
specific asset type)."* Recorded as a platform Idea at
[`backstage/spec/ideas/happening-asset-picker.md`](https://github.com/sneat-co/backstage/blob/main/spec/ideas/happening-asset-picker.md),
because a school picking a room, a community centre picking a hall and a game venue
picking a table are one capability with three vocabularies. **This task is the
schoolus-visible half of that Idea; the Idea is where the design belongs.**

Three things are in the way, all named with evidence in Task 11's row (e) and in the
Idea: assetus has no room/venue asset type (NoticeBoard shoehorns rooms into `dwelling`
subtypes), assetus' published entry point exports **no components at all** so its
existing `AssetsListComponent` / `AssetCardComponent` cannot be reached from another
repo, and nothing has ever written an asset reference onto a happening even though the
`related` map would structurally accept one.

**Acceptance criteria:**

- **AC:asset-type-filter-is-a-parameter** — the picker takes the asset type(s) to offer
  as an input and is not hardcoded to rooms; a caller asking for tables gets tables.
- **AC:picker-is-reachable-from-another-repo** — it is exported from the published
  assetus entry point, and a consumer repo imports it without reaching into an internal
  path.
- **AC:the-room-lands-on-the-happening** — choosing a room writes an asset reference the
  happening actually carries, readable back, and a happening with no room reads as
  having none rather than as an empty string.
- **AC:no-room-vocabulary-in-the-consumer** — schoolus (and NoticeBoard, and GameTable)
  supply the label, not a product-specific asset model. One capability, three
  vocabularies.
- **AC:honest-about-conflicts** — until conflict detection exists, the surface does not
  state or imply that a chosen room is free at that time. Silence, not a false green.

## Open Questions

Ranked. Only the first two are candidates for the founder; the rest are engineering
calls that the implementing agent can take with the evidence recorded here.

1. **Do parent and student portals get a server-side scoped read authority, or a
   proven role-aware Firestore-rules design?** *(founder / architecture — gates the
   committed family window)* This has been open since
   `school-portal/school-portal-mvp` was written. Its status has changed: the family
   window is **committed**, so this is no longer a question of whether School Portal is
   an admin tool or a family-first product — it is the sequencing decision for a
   product that is going to be both. v1 ships without it; v2 cannot. Three facts
   narrow it usefully. `InviteDbo.MemberRole` already exists so an invitee can be added
   as a customer rather than a member, and the remaining gap is a conditional around
   `claim_personal_invite.go`'s unconditional `AddUserID`. Cross-space references *are*
   representable — `ContactDbo` embeds `WithMultiSpaceContacts`, keyed by a
   space-qualified `SpaceItemID` — though no endpoint yet creates one across two
   Spaces and `GetRelatedContacts` does not traverse. And with no `userIDs` entry the
   rules deny by default, which is correct, and is why family reads need scoped
   server-side endpoints and an explicit amendment to `schoolus#REQ:read-path` rather
   than a quiet exception.
2. **Is the per-school subdomain real?** *(founder / product)* The `school-portal`
   Idea and the platform MVP Feature both assert
   `<school>.school-portal.app` resolving to a `spaceID`; the implementation claims a
   path-based slug namespace. Two live specs assert something the code does not do.
   Task 1 is unblocked either way (state what is served today), but the intent should
   be settled before more copy is written against it.
3. **How does a lesson relate to a Group?** *(engineering)* Participants on the
   happening (duplicates the roster, drifts), or a schoolus link record (backend
   change). The third option — the happening living in the Group's own Space — is gone
   with the child Space. The re-scope helps here: a Group is now a set of contact ids
   and a happening's participants are contact ids, so the two objects finally speak the
   same language. Blocks the group-aware part of Tasks 10–11, not the schedule itself.
4. **Does the Schedule create lessons, or only read them?** ~~*(engineering)*~~
   **RESOLVED — founder decision, 2026-09-02. The Schedule only READS. Lessons are
   created through calendarius' own new-happening flow, which the week view brings with
   it.** School Portal writes no lesson-creation surface of its own.

   The question was posed as a dilemma — read-only leaves the surface permanently
   empty, creating expands the task — and the dilemma was false, because it assumed
   School Portal would have to *build* the create path. It does not. Mounting
   `calendariusRoutes` mounts three routes, not one:
   `calendar`, `new-happening` and `happening/:happeningID`
   (`calendarius/frontend/libs/extensions/calendarius/runtime/src/lib/calendarius-routing.ts:4-31`),
   and `CalendarAddButtonsComponent` links straight into the second of them
   (`.../ui/src/lib/components/calendar/components/calendar-add-buttons/calendar-add-buttons.component.ts:30-43`,
   navigating to `space/{spaceType}/{spaceID}/new-happening?type=…&wd=…`). So the
   moment Task 10 mounts the week view, the admin has the add-a-lesson button, the
   create form and the lesson detail page — none of it schoolus code.

   In the founder's own terms: *"Admin can create recurring happenings that take place
   on Thursday 4pm, add guitar tags, add teacher contact to the happening with teacher
   role. Should be able to send invites to students for the lesson."* Task 11's
   **What exists today** table checks each clause of that sentence against the code and
   reports what is true. Two clauses hold, three do not, and the three become Tasks
   16–19 below, filed against the repo that owns each — not against schoolus, which
   owns none of them.

   **A correction this resolution forces, and the reason it is recorded here rather
   than only in Task 10.** This plan and the school-schedule Feature both state that
   "`@sneat/extension-calendarius-runtime` does not exist (404 on npm)". That is true
   of *that name* and false of the thing. The runtime library's `package.json` declares
   its name as **`@sneat/extension-calendarius`** — no `-runtime` suffix — and it is
   published, at **0.24.3**, exporting exactly `provideCalendarius` and
   `calendariusRoutes` (`.../runtime/src/index.ts:1-2`). The precedent is already in
   the fleet: `sneat-apps` imports `calendariusRoutes` from `@sneat/extension-calendarius`
   and spreads it into the space route table
   (`libs/space/pages/src/lib/space/space-routing.module.ts:5` and `:120`, pinned
   `0.24.2` in its `package.json:74`). The npm 404 was a wrong package name, not a
   missing package, and the "build a small read-only grid" conclusion drawn from it
   rested on a false premise. **Resolving that trade is Task 10's, not this
   resolution's** — the version-skew argument (0.24.x UI into a 0.27.x bundle with an
   NG0201 history) survives the correction and may still decide it — but a create path
   only exists if the routes are mounted, so the two questions are now coupled and the
   fact is recorded where both can see it.

   **The version-skew trade this note left open is now also resolved, in Task 10
   itself (parallel change, same day).** `-ui@0.24.4`'s peer dependencies were
   checked directly (`npm view` + `pnpm why`) rather than assumed: they are fully
   satisfied by this repo's own pins, every `@sneat/*` package resolves to exactly
   one copy, and a real Chromium `prod-smoke` run against the built bundle found no
   `NG0201`. Task 10 reuses `CalendarComponent` (PR #39, merged and live) —
   see its note.
5. **What repairs the recurring briefs already written under the v0.6.5 pin?**
   *(engineering)* — **Narrowed by Task 10.** Week-view rendering does not
   depend on a brief's `related` map at all — inferred from reading
   `calendar-weekday.component.html` (renders from `day.slots`/`title`;
   `related` is consumed only by the contact filter, not by rendering a day's
   slots); the pure-function test that once asserted this was deleted along
   with the empty-state banner it supported (Task 10's SF-2 fix round; see its
   note) — so a stripped brief renders correctly in the grid; it only loses
   participant/price detail. This question now belongs to Task 11 alone: a
   fallback read of the full happening document when a brief looks stripped,
   or a one-off backfill. Separate from, and outlives, the pin move (which is
   itself done — see Task 10's note).
6. **Should the `school-portal` Feature tree in `backstage` move into this repo, or
   should `backstage` absorb this one?** *(process)* Every artifact here now names the
   `school-portal` Idea as its `Source Ideas`, so the deferrals are at least visible
   from the product graph. What remains is whether two trees is the right shape at all.
   Related and more urgent: `backstage`'s `school-portal/landing` Feature currently
   requires the apex messaging that Task 1 removes, and `school-portal/roles-permissions`
   carries a `REQ:teacher-scope` that Decision 0001 knowingly ships against. **Both need
   amending in `backstage`**, or this repo's corrections will be reverted by whoever
   next checks the trees against each other.

**Closed by this revision.** *Does a typed parent↔student relationship exist in
contactus today?* — **yes**, `RelatedAsParent`/`RelatedAsChild`, the
`FamilyMemberRelation` enum and a shipped relationship form; see
`school-people#REQ:parent-child-link`, and carry the two caveats (single-space
traversal, free-form `RelatedAs`). *Should `pupil` be tolerated as a read-time
synonym?* — **yes on read, never on write**, and `guardian` is not adopted at all; see
`school-people#REQ:role-strings`.

**Reopened, then closed the other way, by Task 10 (2026-09-02).** *Reuse
calendarius' week view, or build a small grid?* This revision's own answer —
"build the grid; the runtime package does not exist and the UI package is
three minor versions behind this bundle" — is recorded rather than quietly
overwritten, because it was **wrong on the facts**, not merely superseded: it
compared `@sneat/extension-calendarius-ui`'s own package version (0.24.x) to
`@sneat/extension-calendarius-contract`'s version (0.27.x) — two different
packages — and the "runtime package does not exist" claim, true when written,
was stale by the time Task 10 started. Verified via `npm view` and `pnpm why`:
`-ui@0.24.4`'s peer dependencies are fully satisfied by this repo's own pins,
every `@sneat/*` package resolves to exactly one copy, and a real Chromium
prod-smoke run against the built bundle confirmed no `NG0201`. **Reuse
`CalendarComponent`** — see Task 10's note (PR #39, merged and live).

---

## Resolution

**Reconciled Draft → Implemented outside the tracked `change-status` flow** (15 task(s) marked complete; this did not walk the legal-transition matrix).

Tasks 1,2,3,4,5,6,7,9,12,13,14 shipped in PR #25 (2026-09-02, 'the school's people surfaces, an honest menu and overview, and a landing that stops lying') plus its follow-up fix round; the plan board was left at all-planning because the tracked change-status flow was skipped during a fast-moving implementation session. Tasks 8, 10, 11 and 15 are corrected back to blocked in a follow-up reconcile call, since they were not shipped.

**Reconciled Implemented → Blocked outside the tracked `change-status` flow** (4 task(s) marked blocked; this did not walk the legal-transition matrix).

The --tasks=complete pass above swept every task, including these four, which PR #25 explicitly did NOT ship. Correcting them back to blocked: Task 8 (Groups) deferred as a scheduling call recorded in the PR #25 commit message (now also in the task body) — the groups route renders NotBuiltYetPageComponent. Tasks 10-11 (Schedule) blocked on the sneat-go calendarius pin (v0.6.5 deployed vs v0.6.14/v0.6.15 needed), same blocker sneat-apps PR #3503 is independently waiting on. Task 15 (authenticated e2e harness) was never attempted and is transitively blocked on Tasks 8 and 11, which it depends on -- leaving it complete would be a new overclaim of exactly the kind this reconciliation exists to remove.

**Reconciled Blocked → Complete, Task 8 only (phase B).** The `sneat-core-modules` role-write policy this task's design was queued behind landed at v0.68.1; schoolus's own pin was bumped to it. A Groups list, create flow (name + at least one existing member), Group detail/roster and add-existing-member pages shipped, all writing the `group:<id>` / paired `group-name:<id>:<name>` tags through a real, already-deployed contactus write — see Task 8's own body above for the client-contract gap this hit and how it was worked around (`GroupMembershipService` calling `contactus/update_contact` directly, not through the incomplete `CONTACT_SERVICE.updateContact()` wrapper), **and for the version-gated caveat on that write's server-side authorization** — an adversarial review of this PR found the original text here overclaimed it as unconditionally "server-enforced" when production's deployed contactus pin (v0.1.14) predates the gate (introduced in v0.2.0); corrected in place, in Task 8's body and in decision 0002. Verified: `ext-schoolus-ui`/`schoolus-app` lint, test and build all green (97 frontend tests: 74 ext-schoolus-ui + 1 ext-schoolus-runtime + 22 schoolus-app — corrected from an initial miscount of 94 in the PR's own commit message; an adversarial review had separately measured 75 (52+1+22) against the commit before this fix, and the count grew further here because this fix itself added tests enforcing `AC:ui-never-says-team-or-tag` against the four Group page templates); `prod-smoke.spec.ts`'s route walk extended with the three new routes and run locally against the production bundle (24/24 passing). Task 15 remains blocked — it also depends on Task 11 (Schedule), still gated on the `sneat-go` calendarius pin — so this reconciliation touches only Task 8's own status line, not Task 15's.

**Open Question 4 resolved (founder, 2026-09-02); Task 11 reopened `blocked → planning`
and re-scoped read-only; Tasks 16–19 added.** The Schedule only reads. Lessons are
created through calendarius' own new-happening flow, which mounting `calendariusRoutes`
brings with the week view — so Task 11's two acceptance criteria became satisfiable
without schoolus building a create path, which was the whole substance of the question.
Task 11 now carries a **What exists today** table checking each clause of the founder's
sentence against code: recurrence **works**; happening tags are **model-only and
orphaned** (the field is on `HappeningDbo`, and no path can populate it); a typed role
on a participant is **absent** from the wire DTO, not merely from the UI; inviting a
student is **absent**, though eventius' deployed, attend-not-join RSVP engine is the
right primitive and does not breach Decision 0001; and a room reference is
**model-only and unwired**. The four absences became Tasks 16–19, each naming its owning
repo — none of them schoolus, none of them blocking Tasks 1–15. At the time of this
change Task 11 was still sequenced behind Task 10 and Task 10's `sneat-go` pin gate;
both resolved minutes later in a parallel session — see the Task 10 entry immediately
below. Task 10's body picked up one correction from this change: the runtime package
this plan twice called a 404 is published under a different name
(`@sneat/extension-calendarius@0.24.3`) and already consumed by `sneat-apps`.

**Reconciled Blocked → Complete, Task 10 only.** The `sneat-go` calendarius pin
this task was gated on moved (production now pins `calendarius/backend v0.8.2`,
deployed 2026-09-02 15:35Z, ⊇ v0.6.14/v0.6.15). On picking the task back up, a
founder-directed scope change reversed this plan's own "build a small grid"
call (see Task 10's note and the reopened-then-closed-the-other-way entry
above): the shipped surface mounts calendarius' own `CalendarComponent` week
view, with its `new-happening` / `happening/:happeningID` routes and
`provideCalendarius()` wired on the school space route, rather than a
schoolus-built grid and read service. Task 11 is `planning`, no longer
blocked by this task or the pin — what remains for it is its own
schoolus-specific lesson-detail surface (see its note). Verified:
`ext-schoolus-ui` 83 tests, `schoolus-app` 24 tests (7 net-new across both:
`weekly-schedule.logic.spec.ts`'s 4-case pure-function suite, a route-table
check in `schoolus-routing.spec.ts`, and two real-app-shell DI tests in
`space-route-di.spec.ts`), both projects' lint clean, `nx build schoolus-app`
clean, and a Chromium `prod-smoke.spec.ts` run against the real built bundle
(26/26 routes, including the two new calendarius ones, no `NG0xxx`) —
WebKit could not run in this sandbox (missing system libraries); the repo's
own CI runs all configured engines. `specscore spec lint`: 0 violations.

**Corrected below, not silently overwritten: this entry's own numbers and the
WebKit claim were stale even before the next correction.** An adversarial
review of PR #39 found it merge-blocking to call this task's surface "live in
production" while the PR was still open (MB-2), and separately found the
repo's own `prod-smoke.yml` runs Chromium only, not "all configured engines"
(SF-4a) — both fixed in a review round on the same PR, which also mounted a
`calendar` redirect route (MB-1, a real `NG04002` on a created lesson's
post-create fallback), removed a duplicate schoolus empty-state banner and its
second Firestore listener (SF-2), and bumped `@sneat/extension-calendarius{,-ui}`
to `0.24.4` (SF-4b, a real upstream peer-pin fix). Net test counts after that
round: `ext-schoolus-ui` 80 tests (net −3: the 4-case pure-function suite
above was deleted with the banner it supported, and 1 route/redirect test was
added), `schoolus-app` 25 tests (net +1: the `calendar` redirect DI test).
Chromium `prod-smoke.spec.ts`: 27/27 (26 above +1 for the new `calendar`
route). **Reconciled `in_progress` → `complete`, Task 10, on this merge.** PR
#39 merged into `main` at `ab4c273` (2026-09-02); `main`'s Frontend CI, Deploy
landings + app (Cloudflare), and Production-bundle smoke all ran green on the
merge commit — the week view and lesson creation this task describes are now
actually live in production, not merely built and reviewed.

Evidence: PR #25, PR #24, PR #23, Groups phase B (wb worktree
`groups-phase-b`), PR #38 (OQ4, wb worktree `oq4-lessons`), PR #39 (Task 10,
wb worktree `schoolus-task-10`, merged `ab4c273`)
*This document follows the https://specscore.org/plan-specification*

---
*This document follows the https://specscore.org/plan-specification*

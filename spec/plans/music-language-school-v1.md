---
format: https://specscore.md/plan-specification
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
| **Rooms** | Would need an Assetus dependency to manage a list most schools of this size keep in their head. Revisit on demand — but see the row below, which changes what "revisit" means. |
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
| Lesson participants | `POST /v0/happenings/add_participants` | Role is the literal `"participant"` — no teacher/student distinction on the happening; must be resolved from the contact's own roles | `calendarius` if a typed role is wanted |
| Lesson price | `POST /v0/happenings/set_prices`; `IHappeningPrice` in the contract | Per-happening only. Per-slot `perPerson` exists in Go but **not in the TS contract** | `sneat-ext-contracts` |
| Weekly grid component | **Reused** — calendarius' `CalendarComponent` (`@sneat/extension-calendarius-ui`), the same component sneat.app mounts for its own week view; task 10 | None — the earlier "0.24.x vs 0.27.x" blocker compared the UI package's own version to the unrelated contract package's version; `-ui@0.24.3`'s peer deps are fully satisfied by this repo's pins (verified via `npm view` + `pnpm why`) | — |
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

Read the school's recurring happenings directly from Firestore — the
`recurringHappenings` brief map on `/spaces/{spaceID}/ext/calendarius` — and lay
them out on a weekly grid by weekday code. Honest empty state for a school with
no lessons.

**Reuses calendarius' OWN week view — reversed from the earlier "build a small
grid" call, which was wrong on the facts, not just superseded.** That call rested
on comparing `@sneat/extension-calendarius-ui`'s OWN package version (0.24.x) to
`@sneat/extension-calendarius-contract`'s version (0.27.x) — two DIFFERENT
packages — as if a mismatch between them meant an incompatibility; it does not.
It also claimed the runtime package (`@sneat/extension-calendarius`) does not
exist, which was true when written and is no longer true. Verified via
`npm view @sneat/extension-calendarius-ui@0.24.3 peerDependencies` and `pnpm why`
after installing both: the published `-ui@0.24.3` peer-depends on
`@sneat/extension-calendarius-contract ^0.27.0`, `@sneat/extension-contactus-contract
0.12.2`, `@sneat/extension-contactus-ui 0.14.0` and Angular `>=22 <23` — every one
already satisfied by this repo's own pins (`^0.27.1`, `^0.12.2`, `^0.14.0`, Angular
`22.1.3`). The runtime package (`@sneat/extension-calendarius`) is also published
at 0.24.3 with a matching peer set. `pnpm why` confirms every `@sneat/*` package
resolves to exactly **one** version after adding both — no duplicate-instance /
NG0201 risk from this change — and that was independently confirmed against the
REAL production bundle: `nx build schoolus-app` + `node tools/spa-server.mjs` +
a real Chromium `playwright test prod-smoke.spec.ts` run against it renders all
26 anonymous routes, including the two new calendarius ones, without an
`NG0xxx` (WebKit could not run in this sandbox — missing system libraries — so
Chromium is the evidence; the repo's own CI `prod-smoke.yml` will re-run all
engines).

Mounted as `WeeklySchedulePageComponent` (own file,
`libs/extensions/schoolus/ui/src/lib/pages/schedule/`) — a thin school-branded
shell (back button, title, honest empty state) embedding calendarius'
`CalendarComponent` (selector `sneat-calendar`, the SAME component sneat.app's
own `CalendarPageComponent` mounts for its week view), bound to `tab="week"`.
No custom grid, no custom Firestore-reading service: the platform's own
`CalendariusSpaceService` (from `@sneat/extension-calendarius-ui`) is read
directly — the earlier draft's "mirror `CalendariusSpaceService`'s read shape"
was already the right instinct; the correction is taking the UI package itself
rather than hand-rolling a parallel reader over the same shape.

**`CalendarComponent` requires `SCHEDULE_NAV_SERVICE` unconditionally** —
`CalendarWeekdayComponent` / `CalendarAddButtonsComponent` (rendered inside the
week view, the "+" per weekday) call `inject(SCHEDULE_NAV_SERVICE)` with no
`{ optional: true }`, so omitting it is a `NullInjectorError`, not a degraded
UI. `provideCalendarius()` (from `@sneat/extension-calendarius`) is added to
the school space route (`schoolus-space.routes.ts`), mirroring exactly how
`sneat-apps` wires it on its OWN space route ("Extension implementations
belong to the space route, never app bootstrap" — that file's own words). Its
`new-happening` and `happening/:happeningID` routes are mounted alongside
`schedule` (filtered out of `calendariusRoutes`; calendarius' own `calendar`
route is excluded since this app's `schedule` route is the entry point) —
without them, the week view's own "+" button and a tap on a lesson are dead
links (`NG04002`).

**Creation = calendarius' own add-happening buttons, mounted as-is.** Per
founder direction: schoolus does not build its own "new lesson" affordance —
the "+" on each weekday, and the generic `NewHappeningPageComponent` /
`HappeningPageComponent` it navigates to, are calendarius' unmodified pages,
reused wholesale rather than hidden or stubbed. This makes lesson creation
mechanically reachable through the School Portal for the first time. It does
**not** resolve Open Question 4 in the sense that question was asked — no
schoolus-specific creation UX, validation, or Group/enrolment-policy wiring
was built — but the founder's instruction is the record of intent, so OQ4 is
narrowed rather than silently left open: creation is calendarius' generic
form, full stop, until a schoolus-specific need is named. See OQ4's own note.

**Open Question 5 (brief repair) — narrowed, not the gate it looked like it
would be.** The custom brief-reading service and fallback this task originally
built (mirroring `sneat-apps` PR #3503's stripped-brief read of the full
happening document) was dropped along with the custom grid: `CalendarComponent`
reads through calendarius' own services directly, and — proven by
`weekly-schedule.logic.spec.ts`'s `hasNoRecurringLessons` test over a brief
with no `related` map — **week-view rendering does not depend on a brief's
`related` map at all**, only on `title`/`slots`/`status`, none of which the
pre-fix pin ever stripped. A brief stripped of `related` (because it was
priced before the calendarius `v0.6.14` fix) therefore still renders correctly
in the week grid; it only loses participant/price detail, which is squarely
Task 11's concern, not this one's. OQ5's actual question — fallback read vs.
one-off backfill for stripped briefs — stays open, narrowed to Task 11
whenever it is picked up. See OQ5's own note.

**The `sneat-go` calendarius pin has moved.** Production now pins
`calendarius/backend v0.8.2` (deployed 2026-09-02 15:35Z), which is `⊇
v0.6.14`/`v0.6.15` — the participant/price fixes the earlier "Gated" note here
was waiting on. That gate is resolved; it no longer blocks this task or Task
11 (which remains blocked on Open Question 4 alone — see its own note).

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
**Status:** blocked
**Size:** M

> **Still blocked, but no longer transitively.** Task 10 is now `complete` —
> its `sneat-go` calendarius-pin gate resolved (production pins `v0.8.2`), and
> calendarius' own generic add-happening / happening-detail pages are mounted
> and reachable from the Schedule surface (see Task 10's note). What remains
> open is Open Question 4 itself, narrowed by that: not "can a happening be
> created" (mechanically, now yes, through calendarius' unmodified form) but
> whether School Portal builds its OWN schoolus-specific lesson-detail
> surface — participants and price resolved to contactus names, per this
> task's acceptance criteria — rather than leaving lesson detail to
> calendarius' generic page. Reopens to `planning` once that is decided.

Open a lesson to show its participants resolved to contactus names by id, and its
price when one is set — and nothing where one is not.

> **Decide the scope before starting, not inside the task.** As written this task has
> two acceptance criteria — `ac:lesson-shows-teacher-and-students` and
> `ac:price-shown-when-set` — that a read-only surface cannot satisfy, because nothing
> else in School Portal creates a happening, so there is no lesson to open. Either this
> task also *creates* lessons (via the live `create_happening` / `add_slot` /
> `add_participants` / `set_prices` endpoints, which stays inside the read/write
> convention but is a larger task), or the two criteria are re-pointed at a
> create-lessons task of their own. Shipping it read-only against these criteria means
> declaring done a surface that is permanently empty.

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
4. **Does the Schedule create lessons, or only read them?** *(engineering)* —
   **Narrowed by Task 10, not closed.** Per founder direction, Task 10 mounted
   calendarius' own generic add-happening / happening-detail pages (its
   unmodified `NewHappeningPageComponent` / `HappeningPageComponent`) alongside
   the week view, rather than hiding or stubbing their "+" buttons — so
   creation is now mechanically reachable, through calendarius' generic form.
   What is still undecided is whether School Portal builds its OWN
   schoolus-specific lesson-detail surface — participants and price resolved
   to contactus names, per Task 11's acceptance criteria — or leaves lesson
   detail to calendarius' generic page permanently. **Decide before Task 11
   starts, not inside it.**
5. **What repairs the recurring briefs already written under the v0.6.5 pin?**
   *(engineering)* — **Narrowed by Task 10.** Week-view rendering does not
   depend on a brief's `related` map at all (proven by
   `weekly-schedule.logic.spec.ts`'s stripped-brief test case), so a stripped
   brief renders correctly in the grid; it only loses participant/price
   detail. This question now belongs to Task 11 alone: a fallback read of the
   full happening document when a brief looks stripped, or a one-off backfill.
   Separate from, and outlives, the pin move (which is itself done — see
   Task 10's note).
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
`-ui@0.24.3`'s peer dependencies are fully satisfied by this repo's own pins,
every `@sneat/*` package resolves to exactly one copy, and a real Chromium
prod-smoke run against the built bundle confirmed no `NG0201`. **Reuse
`CalendarComponent`** — see Task 10's note.

---

## Resolution

**Reconciled Draft → Implemented outside the tracked `change-status` flow** (15 task(s) marked complete; this did not walk the legal-transition matrix).

Tasks 1,2,3,4,5,6,7,9,12,13,14 shipped in PR #25 (2026-09-02, 'the school's people surfaces, an honest menu and overview, and a landing that stops lying') plus its follow-up fix round; the plan board was left at all-planning because the tracked change-status flow was skipped during a fast-moving implementation session. Tasks 8, 10, 11 and 15 are corrected back to blocked in a follow-up reconcile call, since they were not shipped.

**Reconciled Implemented → Blocked outside the tracked `change-status` flow** (4 task(s) marked blocked; this did not walk the legal-transition matrix).

The --tasks=complete pass above swept every task, including these four, which PR #25 explicitly did NOT ship. Correcting them back to blocked: Task 8 (Groups) deferred as a scheduling call recorded in the PR #25 commit message (now also in the task body) — the groups route renders NotBuiltYetPageComponent. Tasks 10-11 (Schedule) blocked on the sneat-go calendarius pin (v0.6.5 deployed vs v0.6.14/v0.6.15 needed), same blocker sneat-apps PR #3503 is independently waiting on. Task 15 (authenticated e2e harness) was never attempted and is transitively blocked on Tasks 8 and 11, which it depends on -- leaving it complete would be a new overclaim of exactly the kind this reconciliation exists to remove.

**Reconciled Blocked → Complete, Task 8 only (phase B).** The `sneat-core-modules` role-write policy this task's design was queued behind landed at v0.68.1; schoolus's own pin was bumped to it. A Groups list, create flow (name + at least one existing member), Group detail/roster and add-existing-member pages shipped, all writing the `group:<id>` / paired `group-name:<id>:<name>` tags through a real, already-deployed contactus write — see Task 8's own body above for the client-contract gap this hit and how it was worked around (`GroupMembershipService` calling `contactus/update_contact` directly, not through the incomplete `CONTACT_SERVICE.updateContact()` wrapper), **and for the version-gated caveat on that write's server-side authorization** — an adversarial review of this PR found the original text here overclaimed it as unconditionally "server-enforced" when production's deployed contactus pin (v0.1.14) predates the gate (introduced in v0.2.0); corrected in place, in Task 8's body and in decision 0002. Verified: `ext-schoolus-ui`/`schoolus-app` lint, test and build all green (97 frontend tests: 74 ext-schoolus-ui + 1 ext-schoolus-runtime + 22 schoolus-app — corrected from an initial miscount of 94 in the PR's own commit message; an adversarial review had separately measured 75 (52+1+22) against the commit before this fix, and the count grew further here because this fix itself added tests enforcing `AC:ui-never-says-team-or-tag` against the four Group page templates); `prod-smoke.spec.ts`'s route walk extended with the three new routes and run locally against the production bundle (24/24 passing). Task 15 remains blocked — it also depends on Task 11 (Schedule), still gated on the `sneat-go` calendarius pin — so this reconciliation touches only Task 8's own status line, not Task 15's.

**Reconciled Blocked → Complete, Task 10 only.** The `sneat-go` calendarius pin
this task was gated on moved (production now pins `calendarius/backend v0.8.2`,
deployed 2026-09-02 15:35Z, ⊇ v0.6.14/v0.6.15). On picking the task back up, a
founder-directed scope change reversed this plan's own "build a small grid"
call (see Task 10's note and the reopened-then-closed-the-other-way entry
above): the shipped surface mounts calendarius' own `CalendarComponent` week
view, with its `new-happening` / `happening/:happeningID` routes and
`provideCalendarius()` wired on the school space route, rather than a
schoolus-built grid and read service. Task 11 remains blocked — on Open
Question 4 alone now, not transitively on this task. Verified: `ext-schoolus-ui`
83 tests, `schoolus-app` 24 tests (7 net-new across both:
`weekly-schedule.logic.spec.ts`'s 4-case pure-function suite, a route-table
check in `schoolus-routing.spec.ts`, and two real-app-shell DI tests in
`space-route-di.spec.ts`), both projects' lint clean, `nx build schoolus-app`
clean, and a Chromium `prod-smoke.spec.ts` run against the real built bundle
(26/26 routes, including the two new calendarius ones, no `NG0xxx`) —
WebKit could not run in this sandbox (missing system libraries); the repo's
own CI runs all configured engines. `specscore spec lint`: 0 violations.

Evidence: PR #25, PR #24, PR #23, this change (Groups phase B, wb worktree
`groups-phase-b`), PR #TBD (Task 10, wb worktree `schoolus-task-10`)

*This document follows the https://specscore.md/plan-specification*

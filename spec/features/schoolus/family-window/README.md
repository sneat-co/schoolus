---
format: https://specscore.md/feature-specification
status: Draft
---

# Feature: family-window

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/family-window?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/family-window?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/family-window?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/family-window?op=request-change) |
**Status:** Draft
**Date:** 2026-09-02
**Owner:** alex
**Source Ideas:** [school-portal](https://github.com/sneat-co/backstage/blob/main/spec/ideas/school-portal.md)
**Supersedes:** —

## Summary

School Portal's parent-facing surface: an invited parent sees **their own child's**
lessons, and the child's schedule appears on the **family calendar** in sneat.app.

This Feature is a **product-side stub**. It specifies only what School Portal does;
the access model it stands on is a platform capability specified once, outside this
repo, at
[`backstage/WINDOW-MODEL.md`](https://github.com/sneat-co/backstage/blob/main/WINDOW-MODEL.md)
and recorded as
[ADR 0022](https://github.com/sneat-co/backstage/blob/main/docs/decisions/0022-window-model-non-member-scoped-access-and-cross-space-projection.md).
Read the platform document first. Nothing here re-specifies the invariant, the link
chain, the privacy floor or the lifecycle — a second copy of those in this repo would
drift, and the divergence would be a privacy bug rather than a documentation one.

## Problem

v1 is deliberately staff-only, and
[Decision 0001](../../../decisions/0001-school-people-are-contacts-not-members.md)
records why: a parent who claims an invite becomes a Space member, and the deployed
Firestore rules give any member the **whole school subtree** — every other child's
record, every family's contact details, every fee. There was no mechanism to give a
parent less.

That is now a decided platform capability rather than an open question, and the
founder has set the anchor requirement for what it must deliver: when a student
enrols in a class, **the class surfaces on the family calendar**, so the family can
plan around it. School Portal is its first consumer.

Two things make this Feature worth writing before the capability is built. First, it
is the acquisition surface — the parent is the user School Portal exists to bring
into the ecosystem, and the shape of their first screen decides whether that works.
Second, its requirements are what the platform capability has to be tested against;
without them the capability is specified against nobody.

## Behavior

### The school grants a window, and the parent is never a member

#### REQ: parent-is-not-a-space-member

Inviting a parent MUST create a **Window** as specified in
[`WINDOW-MODEL.md`](https://github.com/sneat-co/backstage/blob/main/WINDOW-MODEL.md),
with the school as host Space, the student as subject, the parent as holder, and
relation `parent`.

> **This assumes school-grants, which is the platform document's stated position and
> is BLOCKING on founder ratification** (platform Open Question 6). It decides who
> owns the Window record, who consents, who revokes and whose obligation erasure is.
> If the founder rules the other way, this REQ and `REQ:two-distinct-revocations`
> both change. It is listed in this Feature's Open Questions so the product spec is
> not silently settling an open platform question.

Claiming that invite MUST NOT append the parent's uid to the
school Space's `userIDs`, and MUST NOT append the school's `spaceID` to the parent's
`users/{uid}.spaceIDs`. Both are read gates; the platform document explains why
closing only the first closes nothing.

School Portal MUST NOT define its own parallel notion of parent access — no schoolus
role string, no schoolus permission record, and no client-side filter standing in for
an authority check.

### The child's classes appear on the family calendar

#### REQ: enrolment-projects-to-family-calendar

When a student becomes a **confirmed** participant of a recurring lesson, that
lesson MUST appear on the calendar of the family Space the parent nominated, through
the platform's write-time projection. A **pending** enrolment — one awaiting
confirmation under the school's enrolment policy — MUST NOT project.

The projected entry MUST be attributed to the school by name, so the family can tell
a school lesson from something they created themselves, and MUST carry the typed
`source` back-ref to the originating happening.

#### REQ: projection-carries-only-this-child

A projected lesson MUST carry only the subject student's own participation. It MUST
NOT carry any other participant of the class, at the happening level or at the slot
level. This is the platform privacy floor; School Portal restates it here only
because it is the requirement a schoolus reviewer must check, and because getting it
wrong publishes a class roll into a family's Space.

#### REQ: schedule-changes-follow

A lesson that is moved, cancelled for one occurrence, cancelled outright, or from
which the student is unenrolled MUST be reflected on the family calendar. A family
planning around a lesson that is not happening is a worse outcome than an empty
calendar.

### The parent's own surface

#### REQ: parent-sees-only-their-children

The parent surface MUST show only students the parent holds a Window for, and MUST
NOT disclose the existence of any other student — including through search, counts,
empty states, or the difference between "not found" and "not permitted".

#### REQ: detail-reads-are-server-scoped

Attendance, fees and documents MUST be read through **server-authorized scoped
endpoints** whose scope is derived from the caller's Windows server-side, not through
direct Firestore reads. A client-supplied student id is a filter, never an authority.
Refusals are `403`, and MUST NOT distinguish "no such student" from "not your
student" — the difference is an enumeration oracle over the school roll.

This is the one place School Portal departs from the repo's `REQ:read-path`
convention — which already foresees exactly this carve-out. The justification differs
by surface and should not be overstated: for the **calendar** no rules formulation can
work, because the target is a shared space-module document that cannot carry per-user
grants. For **attendance, fees and documents** per-document grants *would* work, and
server endpoints are chosen instead as a deliberate cost and revocability trade — one
list to revoke from, rather than a uid fan-out across every record. The platform
document holds the full argument.

### The parent chooses where their child's schedule goes

#### REQ: projection-target-is-chosen

The parent MUST choose which of their own Spaces the child's schedule is projected
into, and MUST be shown who else is in that Space before choosing. Every user already
has both a family and a personal Space, so a target always exists — but it MUST NOT be
picked silently on the parent's behalf.

The choice MUST be offered **inside School Portal's own school-branded surface at
claim time**, not in sneat.app. This follows the onboarding doctrine (school-branded
first contact, never lead with the unfamiliar brand) and the platform document's §9,
which settles the question for all four consuming products. Managing the window
afterwards happens in sneat.app, which is the second visit rather than the first.

#### REQ: two-distinct-revocations

Stopping the calendar feed and ending the grant are **different operations** and MUST
NOT be offered as one control:

- **Stop the projection** — removes the `calendar` scope and deletes the projected
  lessons. Attendance, fees and documents still resolve. It is a home-Space-local act
  (the platform models it as a `suppressed` flag on the home-Space mirror that the
  projector honours), so no family-side actor ever writes into the school's Space.
- **End the grant** — revokes the Window entirely: all projections deleted **and**
  every scope emptied, so all detail endpoints deny.

Only the Window's **holder** — one specific contact, not "anyone in the family Space"
— and the school's staff may perform either. A family Space may contain an
ex-partner or a lodger, and the platform privacy floor warns that they can *see* the
projected schedule; they MUST NOT be able to cut the parent off from it. Ending the
grant is always a host-side operation, whichever surface offers the button.

## Acceptance Criteria

### AC: claiming-a-parent-invite-grants-no-space-read (verifies REQ:parent-is-not-a-space-member)

**Scenario:** a parent claims their invite and cannot read the school
**Given** a school Space containing two unrelated students and their records
**When** an invited parent claims their invite and authenticates
**Then** the parent's uid is absent from the school Space's `userIDs`, the school's id is absent from the parent's `users/{uid}.spaceIDs`, and a direct client read of any school document — a class, an enrolment, another family's contact — is denied.

### AC: enrolment-appears-on-the-family-calendar (verifies REQ:enrolment-projects-to-family-calendar)

**Scenario:** the anchor requirement
**Given** a parent with an active window for their child, and a nominated family Space
**When** the child is confirmed onto a weekly lesson at the school
**Then** that lesson appears on the family Space's calendar, attributed to the school by name, carrying a source back-ref to the originating happening — and it appeared through the family app's existing calendar read, with no schoolus-specific client code.

### AC: pending-enrolment-does-not-project (verifies REQ:enrolment-projects-to-family-calendar)

**Scenario:** a class that needs confirmation
**Given** a lesson whose enrolment policy requires approval
**When** the parent requests a place and the school has not yet approved it
**Then** nothing appears on the family calendar; and when the school approves it, it appears.

### AC: no-other-child-in-the-projection (verifies REQ:projection-carries-only-this-child)

**Scenario:** a group class does not publish its roll
**Given** a weekly group lesson with six enrolled students, one of whom is the subject
**When** the lesson is projected into the subject's family Space
**Then** the projected record names only the subject as a participant, at the happening level and in every slot, and contains no reference to the other five.

### AC: cancellation-reaches-the-family (verifies REQ:schedule-changes-follow)

**Scenario:** a cancelled lesson stops showing
**Given** a projected weekly lesson visible on the family calendar
**When** the school cancels one occurrence, and separately unenrols the student
**Then** the cancelled occurrence is shown as cancelled rather than as a normal lesson, and after the unenrolment the lesson is gone from the family calendar entirely.

### AC: parent-cannot-reach-another-family (verifies REQ:parent-sees-only-their-children)

**Scenario:** a parent probes for someone else's child
**Given** a parent with a window for their own child only
**When** they call every parent-facing read endpoint with another student's contact id
**Then** each answers `403`, the response is indistinguishable from the one for an id that does not exist, and no field of the other student is returned.

### AC: target-is-chosen-in-the-school-branded-surface (verifies REQ:projection-target-is-chosen)

**Scenario:** the parent picks where their child's schedule goes, before ever seeing sneat.app
**Given** an invited parent who belongs to one family Space with three members and one personal Space
**When** they claim their invite
**Then** the choice of target Space is presented inside School Portal's own school-branded surface, both Spaces are offered, the three members of the family Space are shown before the choice is confirmed, no projection is written until a choice is made, and the parent is not sent to sneat.app to complete it.

### AC: detail-reads-go-through-the-server (verifies REQ:detail-reads-are-server-scoped)

**Scenario:** attendance is never read straight from Firestore
**Given** a parent with an active window whose scope includes `attendance`
**When** they open their child's attendance
**Then** the data arrived from a server-authorized endpoint and no direct client Firestore read of the school's Space was attempted or succeeded; and when the same endpoint is called with a student id outside the parent's windows, it answers `403` with a response identical to the one for a student id that does not exist.

### AC: holder-can-stop-the-projection (verifies REQ:two-distinct-revocations)

**Scenario:** the parent switches off the calendar feed without giving up the window
**Given** a family Space receiving a child's projected lessons, whose members are the parent (the Window's holder) and one other adult who is not
**When** the parent stops the projection
**Then** the projected lessons are removed from the family calendar; the school is not required to act; no write is made into the school's Space; and the parent can still open the child's attendance and fees, because only the `calendar` scope was removed.

### AC: a-non-holder-cannot-revoke (verifies REQ:two-distinct-revocations)

**Scenario:** another member of the family Space cannot cut the parent off
**Given** the same family Space, and the other adult who is not the Window's holder
**When** that person attempts to stop the projection or end the grant
**Then** both are refused, and the child's lessons remain on the family calendar.

### AC: ending-the-grant-denies-everything (verifies REQ:two-distinct-revocations)

**Scenario:** the school ends the window
**Given** an active window with `calendar`, `attendance` and `billing` in scope
**When** the school ends the grant
**Then** the projected lessons are deleted, every detail endpoint answers `403` for that parent, and the parent's contact record and their link to the child as parent are unaffected.

## Architecture & Dependencies

- **Platform capability** —
  [`backstage/WINDOW-MODEL.md`](https://github.com/sneat-co/backstage/blob/main/WINDOW-MODEL.md)
  ([ADR 0022](https://github.com/sneat-co/backstage/blob/main/docs/decisions/0022-window-model-non-member-scoped-access-and-cross-space-projection.md)).
  The invariant, the Window record, the authority port, the privacy floor and the
  lifecycle all live there. **This Feature adds none of them.**
- **Blocked on platform work, in order** — the second read gate must be closed in
  `sneat-core-modules`; then the Window record and `WindowAuthority` port; then the
  calendarius projector. The platform document carries the delivery order and the
  reason it cannot be reordered. Note that closing the second gate is **a fork
  awaiting ratification, not a one-line change**: `UserDbo.validateSpaces()` requires
  `len(Spaces) == len(SpaceIDs)`, so suppressing the `spaceIDs` append alone makes the
  claim fail validation. The platform document states the two options and recommends
  one.
- **Reuses, does not fork** — the parent is a contactus contact carrying a `userID`;
  the parent↔child edge is contactus' existing `RelatedAsParent`/`RelatedAsChild`;
  the lesson is a calendarius recurring happening. schoolus' own `EnrolmentDbo`
  already carries only a `StudentContactID` and no person data, and that discipline
  holds here.
- **Recurring lessons only, in the first cut** — calendarius' space-module document
  denormalises only `recurringHappenings`, so a one-off masterclass or trial lesson
  has nowhere to land on a family calendar. Trial lessons are one of the onboarding
  doctrine's bridges, so this constraint should be revisited early.
- **Funnel** — this Feature is funnel channel `FC-school-portal-calendarius-01` in
  [`backstage/docs/architecture/funnel-map.md`](https://github.com/sneat-co/backstage/blob/main/docs/architecture/funnel-map.md),
  and the first of the nine value-first bridges in the onboarding doctrine. The family
  budget bridge comes **within reach but not free**: the projected lesson carries its
  price and the family budget already reads priced happenings from the family Space,
  but its consumer (`sneat-apps` PR #3503) is open and self-gated, and nothing yet
  resolves a cross-space participant to a name — so a family would currently see a raw
  contact id rather than the child's name. Note the funnel map separately records
  `FC-school-portal-budgetus-01` as *planned — no code*, and that stays true: the
  working path is composed (school → projection → family calendarius → budget), not a
  direct channel.

## Not Doing

- **Re-specifying the access model here.** It is a platform capability with four
  consumers. A schoolus-local copy would drift, and a drifted privacy floor is a bug.
- **A student portal.** The same mechanism with `relation: self`, but a separate
  surface with its own age and consent questions. Committed, sequenced after the
  parent window.
- **Messaging, announcements, documents and fees as parent-facing surfaces.** None of
  them exists anywhere in the slice this product composes; the window does not
  conjure them.
- **The enrolment-policy design.** This Feature consumes exactly one thing from it —
  that only *confirmed* participation projects. Instant-vs-approval booking and
  eligibility limits (age, gender) belong to the shared enrolment/booking capability.
- **i18n.** The umbrella's `Not Doing` already commits to adopting a translation layer
  **before any family-facing surface ships**. This is that surface, so that commitment
  becomes a prerequisite of this Feature rather than a v1.1 aspiration.
- **An accessibility claim without an audit.** Same reasoning. The umbrella defers the
  audit to "the first surface a family, rather than an administrator, will use" — this
  is it.

## Open Questions

- **What is a parent called, on the wire and on the screen?** The platform grant
  policy fails closed, so the window role is `customer` unless a sibling is ratified
  into both the grantable and non-member role sets. "Customer" is defensible plumbing
  and a poor word to show a parent. Whether School Portal renders its own label over
  the platform value, or waits for a ratified role, is Open Question 1 of the platform
  document and is not schoolus' to answer alone.
- **What happens when a student turns 18?** The guardian window must end and a `self`
  window replace it. DOB is optional on a contact and the age of majority is
  jurisdictional. Platform Open Question 2 — legal as much as product, and the one
  most likely to be got wrong quietly.
- **Does a school need to see that two students share a household?** The projection
  index necessarily records a home-Space id inside the school's own Space. It grants
  no access, but it is inferable. Platform Open Question 5.
- **BLOCKING — who grants the Window, the school or the family?** Platform Open
  Question 6, and the single most consequential question for this Feature: it decides
  who owns the record, who consents, who revokes, and whether the erasure obligation
  is the school's or the family's. `REQ:parent-is-not-a-space-member` and
  `REQ:two-distinct-revocations` both already encode **school-grants**, which is the
  platform document's recommendation but is not yet ratified. This Feature must not
  be planned until it is.

*Closed by this revision:* which surface a parent lands on first. The onboarding
doctrine's answer — school-branded first contact, with the projection-target choice
offered inside School Portal and management afterwards in sneat.app — is now settled
for all four consuming products in the platform document's §9, and
`REQ:projection-target-is-chosen` follows it. An earlier draft of this Feature
hard-coded "from sneat.app" into that REQ while listing the question as unanswered.

---
*This document follows the https://specscore.md/feature-specification*

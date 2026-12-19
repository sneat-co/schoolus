---
format: https://specscore.org/feature-specification
status: Approved
---

# Feature: family-window

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/family-window?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/family-window?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/family-window?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/family-window?op=request-change) |
**Status:** Approved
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

> **RATIFIED (founder, 2026-09-02).** School-grants stands: the school owns the
> Window record, revokes it and is audited for it. What the ratification **adds** is a
> second way for a Window to *start* — see `REQ:family-initiated-enrollment` — without
> changing who holds authority.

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

**On the host-initiated path** (the school invites, the parent claims) the choice MUST
be offered **inside School Portal's own school-branded surface at claim time**, not in
sneat.app. **On the family-initiated path** (`REQ:family-initiated-enrollment`) there is
no claim and nothing to ask: the family enrols *from* a Space, so the platform derives
the target from the link they made — see the platform document §3b, which narrows its own
Open Question 3 to the host-initiated path for this reason. This follows the onboarding doctrine (school-branded
first contact, never lead with the unfamiliar brand) and the platform document's §9,
which settles the question for all four consuming products. Managing the window
afterwards happens in sneat.app, which is the second visit rather than the first.

#### REQ: family-initiated-enrollment

A family already on Sneat MUST be able to enrol their child at the school **from their
own family Space**, choosing an existing family contact or creating one, without the
school having to invite them first. That family contact MUST be **linked** to the
school's contact for the same person, and the parent's family contact to the school's
parent contact. Links are bidirectional and either side may initiate.

School Portal MUST NOT accept a family-asserted link as authority on its own, and
**enrolment policy alone MUST NOT be treated as that authority**:

- A family-initiated link MAY only name a school-side contact that **the enrolment
  itself creates**.
- Naming a **pre-existing** school-side contact, or one that **already has a confirmed
  Window holder**, MUST fall back to `approval` — **regardless of the class's
  `confirmationMode`**.

`instant` therefore pre-authorises admitting a *new* student, never attaching to an
*existing* record. Without this, a stranger at a school running open sign-ups could name
another family's child and have the link confirm by policy rather than by a human. Until
a link is confirmed, nothing projects and no scope is granted.

A second claim on a child who already has a holder is consequently **always** a human
decision at the school — and what that person may decide was **ratified on 2026-09-02**
(platform Open Question 12):

- **A student MAY have several concurrent holders.** School Portal MUST support any
  number of verified guardians on one student, each with their own separately-revocable
  window projecting into their own home Space. Separated parents both see the timetable,
  and revoking one MUST NOT affect the other.
- **Staff MUST be able to set a per-student `restricted` lock** — for a court order or a
  custody dispute — carrying a **note** saying why it is on. The lock MUST NOT refuse new
  access requests. Instead, while it is set, School Portal MUST force every request for
  that student through **informed approval**: `instant` is overridden so nothing confirms
  by policy, the reviewing staff member MUST be shown the lock note prominently, and the
  approval MUST require a **second, explicit confirmation** that granting it does not
  violate the lock's terms. Two deliberate acts, not one.

  Refusing outright was considered and rejected: a locked student's circumstances
  usually *increase* legitimate traffic — a new social worker, a court-appointed contact,
  a grandparent taking over pickup — and a lock that blocks everything either stops those
  or gets switched off to let them through, which is worse than never setting it.

Setting the lock MUST also present staff with **every existing holder for that student
and require an explicit per-person decision** — suspend this one, keep that one — each
recorded with who decided and when. No holder may be suspended automatically, and none
may survive silently: a holder left undecided MUST surface as an unresolved task rather
than defaulting to kept. This is the platform's OQ13 ratification and it is what stops
staff believing a locked student is protected while the person of concern keeps the
access they already had.

It MUST also not imply the lock is comprehensive. A parent can share their child's
calendar — including the lessons already projected into their own family Space — from
**their own** Space, with no school involvement (platform §3c, Path 2). That sharing is
outside School Portal entirely and the lock cannot reach it. A school enforcing a court
order via the lock has restricted **its own** disclosures; whether the family is
separately bound is not something School Portal knows or should claim to.

This is the ratified alternative to an access-code flow — the founder was explicit that
this path *"should not involve codes"*.

#### REQ: teacher-contact-copied-to-family

On enrolment, the teacher's contact MUST be **copied** into the family Space and
**linked** to its school-side source, so the family has the teacher in their own
address book.

The copy MUST carry **professional fields only** — how the teacher is addressed, their
teaching role, the classes **this child** attends, and whichever contact channel the
school has configured for that teacher.

**The card MUST always reach enrolled families, and the school MUST control its content
per teacher**, choosing one of three tiers: the teacher's **direct** work email and
phone; the **front-office** number in place of them; or **identity-only** — name and
role with **no contact details at all**, the family reaching that teacher through School
Portal itself. School Portal MUST NOT offer a teacher a switch to suppress their own
card, and MUST NOT force direct contact details on them: the preference is settled
between the teacher and the school and recorded as this configuration.

**Identity-only depends on a communication channel School Portal does not yet have.** A
family holding a name-and-role-only card has exactly one route to that teacher — through
the portal — so that tier MUST NOT ship before portal messaging exists. It is recorded
here as a requirement on the future announcements/messaging work, not designed in this
Feature.

It MUST stay **synced while the child is enrolled with that teacher AND the teacher
remains employed by the school**, so a teacher's new work number reaches the families
who need it. When **either** condition ends, syncing MUST stop and the card becomes a
plain frozen contact the family may keep or delete. The allow-list MUST be applied on
**every** sync, not only the first copy.

**The authoritative field list is the platform privacy floor (§4c) and is not restated
here.** An earlier draft of this Feature listed six denied fields where §4c denies
eleven, which is exactly the drift this Feature's Summary promises not to introduce — and
the dangerous direction, since a reader working only from here would conclude the missing
five were permitted. One rule is repeated, because it is the one a reviewer must be able
to check without leaving this document: the teacher's `userID` or account identity MUST
NOT cross under any circumstances.

When the teacher stops teaching this child — **or leaves the school**, which School
Portal MUST treat as an independent trigger — syncing stops and **the copy remains**,
because it is the family's contact by then. This is the single place School Portal
copies person data rather than referencing it, and it is deliberate — see the platform
document §4c.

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

**Scenario:** on the host-initiated path, the parent picks where their child's schedule goes, before ever seeing sneat.app
**Given** an invited parent — the host-initiated path, where a choice is needed because no link names a Space yet — who belongs to one family Space with three members and one personal Space
**When** they claim their invite
**Then** the choice of target Space is presented inside School Portal's own school-branded surface, both Spaces are offered, the three members of the family Space are shown before the choice is confirmed, no projection is written until a choice is made, and the parent is not sent to sneat.app to complete it.

### AC: detail-reads-go-through-the-server (verifies REQ:detail-reads-are-server-scoped)

**Scenario:** attendance is never read straight from Firestore
**Given** a parent with an active window whose scope includes `attendance`
**When** they open their child's attendance
**Then** the data arrived from a server-authorized endpoint and no direct client Firestore read of the school's Space was attempted or succeeded; and when the same endpoint is called with a student id outside the parent's windows, it answers `403` with a response identical to the one for a student id that does not exist.

### AC: family-enrols-from-their-own-space (verifies REQ:family-initiated-enrollment)

**Scenario:** a Sneat family enrols without waiting for an invite
**Given** a family already on Sneat, and a school whose enrolment policy for the class is `instant`
**When** a parent enrols their child from their own family Space, choosing an existing family contact for the child
**Then** the child's family contact is linked to a school student contact and the parent's family contact to a school parent contact, the Window is created with the school as host, the parent's uid is still absent from the school Space's `userIDs`, and no access code was minted at any point.

### AC: family-asserted-link-is-not-authority (verifies REQ:family-initiated-enrollment)

**Scenario:** a family cannot attach itself to someone else's child
**Given** a class whose enrolment policy is `approval`, and a family that submits an enrolment naming a school contact they have no relationship with
**When** the school has not approved it
**Then** no Window is active, no scope is granted, nothing projects, and the school's data for that contact is not readable by the family — and the same holds for a link written directly against the school's Space by a family-side caller.

### AC: instant-policy-does-not-permit-attaching-to-an-existing-child (verifies REQ:family-initiated-enrollment)

**Scenario:** open sign-ups do not hand a stranger someone else's child
**Given** a school running open sign-ups, whose class enrolment policy is `instant`, and an existing school-side student contact for another family's child
**When** a stranger enrols and their family-initiated link names that existing student contact
**Then** the link is **not** confirmed by policy — it falls back to `approval` and waits for a human — no Window activates, nothing is projected onto the stranger's calendar, and every detail endpoint denies; while in the same school an enrolment that **creates** a new student contact does confirm immediately under the same `instant` policy.

### AC: a-second-claim-on-one-child-always-reaches-a-human (verifies REQ:family-initiated-enrollment)

**Scenario:** a contested child is never granted silently
**Given** a student contact that already has one confirmed Window holder, at a school whose policy is `instant`
**When** a second adult submits a family-initiated link naming that same student
**Then** the second claim is held for a human decision rather than granted, the existing holder's Window is unchanged and not revoked, and nothing is projected for the second claimant while it waits.

### AC: two-guardians-can-hold-one-student (verifies REQ:family-initiated-enrollment)

**Scenario:** separated parents both see the timetable
**Given** a student with one confirmed Window holder, and a second guardian whose claim the school has approved
**When** both windows are active and the student is confirmed onto a weekly lesson
**Then** the lesson is projected into **both** holders' home Spaces; and when one holder's window is ended, the lesson remains on the other holder's calendar and their detail endpoints keep resolving.

### AC: a-restricted-student-forces-informed-approval (verifies REQ:family-initiated-enrollment)

**Scenario:** the lock makes every decision deliberate rather than blocking the door
**Given** a student whose record staff have marked `restricted` with a note, at a school whose class policy is `instant`
**When** a new access request is made for that student — a family-initiated link, or a claim of a staff-issued invite
**Then** it does **not** confirm by policy and does **not** activate a window on its own; it waits for a human, who is shown the lock note before deciding; approving it requires a second explicit confirmation that it does not violate the lock's terms, and abandoning that second step leaves the request unapproved; and once both steps are completed the access is granted normally.

### AC: locking-a-student-forces-a-decision-on-each-holder (verifies REQ:family-initiated-enrollment)

**Scenario:** suspend dad, keep grandma — and neither by default
**Given** a student with two existing holders, and staff about to set the `restricted` lock
**When** staff set it and suspend one holder while keeping the other
**Then** both existing holders were presented for an explicit decision before the lock flow completed, the suspended holder's access stops and the kept holder's continues, each decision records who made it and when, and neither holder's disposition changed without someone choosing it; and if staff leave a holder undecided, that holder surfaces as an unresolved task rather than silently keeping access.

### AC: teacher-card-carries-professional-fields-only (verifies REQ:teacher-contact-copied-to-family)

**Scenario:** the family gets the teacher's card, not the teacher's life
**Given** a confirmed enrolment in a class taught by a teacher who also teaches two other classes
**When** the teacher's contact is copied into the family Space
**Then** the family's copy carries the teacher's name, teaching role, this child's class and whichever contact channel the school configured for them; it carries no date of birth, gender, personal address, personal phone, no reference to the other two classes, and no `userID` or account identity; and it records the date it was taken.

### AC: identity-only-card-carries-no-contact-details (verifies REQ:teacher-contact-copied-to-family)

**Scenario:** a teacher whose school has configured identity-only
**Given** two teachers of the same child — one configured `direct`, one configured `identity-only`
**When** both cards are copied into the family Space
**Then** the direct teacher's card carries their work email and phone, the identity-only teacher's card carries name and role and **no contact details of any kind**, neither card is absent, and the identity-only card offers the family a route to that teacher through School Portal rather than a dead end.

### AC: a-student-taking-control-sees-and-can-revoke-holders (verifies REQ:two-distinct-revocations)

**Scenario:** control transfers on the claim, not on a birthday
**Given** a student with two guardian holders, whose date of birth has passed the age of majority
**When** no claim has been made
**Then** nothing has changed — both guardian windows are active and projecting; and **when** the student claims their own account, they are shown both holders, may revoke either, the one they keep continues unchanged, and a subsequent school-initiated grant over them is not activated until the student consents to it as well.

### AC: teacher-card-syncs-while-enrolled (verifies REQ:teacher-contact-copied-to-family)

**Scenario:** a teacher's new work number reaches the families who need it
**Given** a family holding a copied teacher card, whose child is currently enrolled with that teacher and where the teacher is still employed
**When** the school updates that teacher's work phone number
**Then** the family's card shows the new number, and a field outside the professional allow-list added to the teacher's record at the same time does **not** appear.

### AC: teacher-card-freezes-on-either-trigger (verifies REQ:teacher-contact-copied-to-family)

**Scenario:** two independent endings, either sufficient
**Given** two families each holding a card for the same teacher — one whose child stops being taught by them, one whose child is still enrolled
**When** the first child's enrolment with that teacher ends, and separately the teacher leaves the school
**Then** the first family's card stops syncing at the enrolment ending, the second family's card stops syncing when the teacher leaves even though that child's enrolment never changed, and in both cases the card remains in the family's contacts as an ordinary contact they may keep or delete.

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
- **Blocked on platform work, in order** — the second read gate **and the two unguarded
  cross-space related-ref write paths** (platform prerequisite **B′**) must be closed in
  `sneat-core-modules`/`contactus`/`calendarius`; then the Window record and
  `WindowAuthority` port; then the calendarius projector. B′ exists *because*
  `REQ:family-initiated-enrollment` depends on the link being unforgeable — a caller can
  today write a related ref naming an arbitrary contact in an arbitrary Space — so this
  Feature is the reason that prerequisite is on the list. The platform document carries the delivery order and the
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
- **Family-side calendar sharing (platform §3c, Path 2).** A parent sharing their
  child's *full aggregated* calendar — school lessons plus sports club, dentist,
  anything the family keeps — from their own family Space is **not** School Portal's to
  build, and probably the more common way a separated parent gets access. The school is
  not the grantor, has no say and no visibility, and the `restricted` lock does not
  apply. It belongs to the family-identity direction. School Portal's job is to keep
  what it projects accurate and minimal; what a family does with its own Space
  afterwards is the family's.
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
- **When a student takes control, what does School Portal show them?** Platform Open
  Question 2 is **resolved** — nothing happens at a birthday, and control transfers when
  the adult student **claims their own account**: they see every existing holder and may
  revoke each, and from then on any new grant over them needs their consent as well as
  the school's. What remains for this Feature is the surface: how the student is shown
  their holders, and how a school-initiated grant asks an adult student for consent
  without becoming a second approval queue nobody empties.
- **Does a school need to see that two students share a household?** The projection
  index necessarily records a home-Space id inside the school's own Space. It grants
  no access, but it is inferable. Platform Open Question 5.
- **May a teacher decline being copied into families' Spaces?** Platform Open
  Question 11, and the one this Feature is least able to answer alone: `REQ:teacher-
  contact-copied-to-family` copies a **third party's** data into Spaces that third
  party never chose, and a teacher's erasure request would have to reach every family
  that ever held a card. Legal as much as product.
*Closed by the founder ratification of 2026-09-02:* **whether the teacher card is a
snapshot or synced** — it is **synced while enrolled and the teacher is employed, then
frozen** (platform Open Question 10), and `REQ:teacher-contact-copied-to-family` follows
it. **Whether a teacher may decline being copied at all remains open** (platform Open
Question 11) and must not be inferred from the sync ruling: how the card behaves says
nothing about whether the teacher gets a say in it existing.

*Closed by the founder ratification of 2026-09-02:* **who grants the Window** — the
previous BLOCKING question. School-grants stands, and a family-initiated *start* is
added as contact linking rather than access codes (`REQ:family-initiated-enrollment`).
This Feature is no longer blocked on it.

*Closed by an earlier revision:* which surface a parent lands on first. The onboarding
doctrine's answer — school-branded first contact, with the projection-target choice
offered inside School Portal and management afterwards in sneat.app — is now settled
for all four consuming products in the platform document's §9, and
`REQ:projection-target-is-chosen` follows it. An earlier draft of this Feature
hard-coded "from sneat.app" into that REQ while listing the question as unanswered.

---
*This document follows the https://specscore.org/feature-specification*

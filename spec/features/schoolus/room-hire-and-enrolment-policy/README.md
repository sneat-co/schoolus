---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: room-hire-and-enrolment-policy

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/room-hire-and-enrolment-policy?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/room-hire-and-enrolment-policy?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/room-hire-and-enrolment-policy?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/room-hire-and-enrolment-policy?op=request-change) |
**Status:** Draft
**Date:** 2026-09-02
**Owner:** alex
**Source Ideas:** [school-portal](https://github.com/sneat-co/backstage/blob/main/spec/ideas/school-portal.md)
**Supersedes:** —

## Summary

Two founder requirements (2026-09-02), which are one mechanism:

> "Schools should be able to rent out rooms the same way as community centers."

> School admin marks happenings as **immediately bookable** vs **needing
> confirmation**, and sets eligibility **limits** — e.g. participant age (over
> 10), or single-gender classes.

**This Feature deliberately specifies no mechanism of its own.** The mechanism
is the platform Reservation model
([`backstage/RESERVATION-MODEL.md`](https://github.com/sneat-co/backstage/blob/main/RESERVATION-MODEL.md),
[ADR 0023](https://github.com/sneat-co/backstage/blob/main/docs/decisions/0023-reservation-model-shared-venue-rental-and-enrolment-policy.md)),
of which `schoolus` is the **second** consumer — `communitycentrum` designed it
first ([its decision 0007](https://github.com/sneat-co/communitycentrum/blob/main/spec/decisions/0007-booking-model-is-a-platform-capability.md)),
`gametable` and `sneat.club` follow.

What this Feature owns is the school's side of it: which constraint kinds a
school admin is offered, what a family is told when their child is not eligible,
and the fact that a school letting a hall is not a new product.

## Problem

A school has rooms that sit empty at weekends and a hall that a yoga teacher, a
Scout troop or a birthday party would pay to use. It also has classes with real
entry rules — a beginners' guitar course that assumes a child can hold the
instrument, a girls' PE session that exists because of the changing rooms.

Both are refusals a server has to make, and both are currently unmakeable:

- **Nothing enforces enrolment terms.** `POST /v0/happenings/add_participants`
  in Calendarius performs no capacity, policy or eligibility check at all —
  participants are unbounded. Four separate `ConfirmationMode` types exist in
  the fleet (Calendarius, Assetus, Bookius, Eventius) and, as of 2026-09-02,
  none of them changes any production booking.
- **Nothing lets a school hire a room.** There is no venue asset, no room
  containment and no conflict detection in any product's shipped code.

The trap this Feature exists to avoid is writing a fifth confirmation mode and a
school-shaped copy of `communitycentrum`'s venue model. The founder's phrasing —
*"the same way as community centers"* — is the requirement, not a comparison.

## Behavior

### The school does not own this mechanism

#### REQ: mechanism-is-platform

Room hire and enrolment policy for `schoolus` MUST be delivered by the platform
Reservation model, and this repo MUST NOT introduce a school-local booking
store, a school-local confirmation-mode enum, a school-local eligibility model,
or a school-local conflict check. A school room MUST be an Assetus asset under
the school's venue asset, exactly as a community centre's room is. Where a
school need cannot be met by the platform model, it MUST be raised as a change
to that model rather than satisfied locally.

### What a school admin can set

#### REQ: admin-sets-enrolment-policy

A school administrator MUST be able to set, per class or course and per room:
whether a request is **confirmed on submit** or **needs approval**; whether it
requires **no payment, a deposit, or payment in advance** (the two axes are
independent, and all six combinations are legal); and an eligibility limit list
drawn from the platform constraint vocabulary. Each MUST be settable per **room,
per class and per session** — the platform's asset / happening / slot levels
(founder ratification, 2026-09-02) — with an unset value inheriting and an
explicitly empty one overriding. The school
surface MUST offer at minimum `age-min`, `age-max`, `gender` and
`contact-group` (the school's own groups, per
[school-groups](../school-groups/README.md)). The two-way *immediately bookable
/ needs confirmation* control the founder described is the platform's
requirements set rendered for schools; it MUST NOT be persisted as a separate
school-only field.

### Refusals are honest, and missing data is not a refusal

#### REQ: eligibility-is-honest

Every eligibility limit MUST be stated on the class's own surface before anyone
attempts to enrol. Where a named student fails a limit, the response MUST name
the **limit** ("this course is for ages 10 and over") and MUST NOT disclose the
student's date of birth, gender or age. Where the school does not hold the data
a limit needs — no date of birth recorded, or a gender recorded as `unknown` —
the enrolment MUST NOT be refused and MUST NOT be admitted. It MUST **escalate to
staff approval**, even on a class marked immediately bookable, and the response
MUST name exactly what is missing and who can supply it (platform FD1). Where no
approval path exists, it MUST be refused rather than admitted. A staff member MAY
also override a **determined** failure case by case, recording who, when, why and
which limit, on the enrolment record so it is auditable (platform FD3).

### The school's door first, NoticeBoard.cc optionally

#### REQ: rooms-are-listed-school-branded-first

A school's rentable rooms MUST be published on a **school-branded "rooms for
hire" page on the school's own portal** — a renter finds and books them through
the school's door, under the school's name, so the rental traffic feeds the
school's own funnel (founder ratification FD6, 2026-09-02; ECOSYSTEM-FUNNEL §1).
Each school MAY **additionally** opt in to cross-listing its rooms on
NoticeBoard.cc for local discovery; the opt-in MUST be per school and MUST be
revocable. Both surfaces MUST sit on the same platform Reservation engine — this
repo MUST NOT gain a second booking path for the cross-listed case. A room booked
from either surface creates the same reservation in the school's Space, governed
by the **school's** policy.

Two shapes were considered and rejected by the ratification, and are recorded so
they are not reintroduced: **portal-only**, which limits discovery to people who
already know the school; and **NoticeBoard-only**, which would feed a school's
rental traffic to another brand's surface.

### Letting a room is not a different product

#### REQ: hire-is-the-same-surface

A school letting a room to an outside hirer MUST use the same asset, capacity,
availability and conflict model as its own timetable, so that a Saturday
birthday party and a Tuesday guitar lesson cannot be booked into the same room
at the same time. A hirer's booking MUST NOT require the hirer to become a
member of the school Space.

## Acceptance Criteria

### AC: no-school-local-confirmation-enum (verifies REQ:mechanism-is-platform)

**Scenario:** the fifth confirmation mode is not written
**Given** the founder's requirement that a school mark a class immediately bookable or needing confirmation
**When** that requirement is implemented
**Then** it is stored as the platform requirements set, and no new confirmation-mode type exists in this repo.

### AC: school-room-is-a-venue-sub-asset (verifies REQ:mechanism-is-platform)

**Scenario:** a school hall is the same shape as a community centre's hall
**Given** a school that records its building and its rooms
**When** the rooms are created
**Then** they are Assetus sub-assets of the school's venue asset, and a booking of the whole building excludes a booking of any room within it.

### AC: admin-sets-an-age-limit (verifies REQ:admin-sets-enrolment-policy)

**Scenario:** a beginners' course for ages 10 and over
**Given** an administrator editing a course
**When** they set a minimum age of 10 and leave confirmation as immediate
**Then** the limit is stored as a platform eligibility constraint and the course states it publicly.

### AC: underage-student-is-refused-without-disclosure (verifies REQ:eligibility-is-honest)

**Scenario:** a child who is genuinely too young
**Given** a course limited to ages 10 and over and a student whose recorded date of birth makes them 8 at the first lesson
**When** an enrolment is attempted
**Then** it is refused, the response names the age limit, and it does not state the student's age or date of birth.

### AC: missing-date-of-birth-escalates-and-says-so (verifies REQ:eligibility-is-honest)

**Scenario:** the school never recorded a birthday
**Given** a course limited to ages 10 and over, marked immediately bookable, and a student whose date of birth is not recorded
**When** an enrolment is attempted
**Then** it is not confirmed and not refused — it goes to staff for approval, and the response says the date of birth is needed and who can add it, never that the student is too young.

### AC: head-of-department-can-admit-a-younger-child (verifies REQ:eligibility-is-honest)

**Scenario:** a deliberate, recorded exception
**Given** a course limited to ages 10 and over and a nine-year-old whose date of birth IS recorded
**When** the enrolment is attempted and a staff member then overrides the limit with a reason
**Then** the automatic attempt was refused, the enrolment exists only because of the override, and the enrolment record carries who overrode it, when, why, and which limit.

### AC: enrolment-is-refused-server-side (verifies REQ:eligibility-is-honest)

**Scenario:** the browser is not the gate
**Given** a course whose limits the caller does not meet
**When** the enrolment request is sent directly to the API, bypassing the school portal UI
**Then** it is refused by the server and nothing is written.

### AC: hirer-and-timetable-cannot-collide (verifies REQ:hire-is-the-same-surface)

**Scenario:** the birthday party and the guitar lesson
**Given** a school hall booked by an outside hirer on Saturday afternoon
**When** an administrator schedules a lesson in that hall at an overlapping time
**Then** it is refused, naming the room, the existing booking and the time.

### AC: rooms-for-hire-page-is-school-branded (verifies REQ:rooms-are-listed-school-branded-first)

**Scenario:** the renter comes in through the school's door
**Given** a school that has marked two rooms available for hire and has not opted in to cross-listing
**When** a would-be hirer looks for them
**Then** they are published on the school's own portal under the school's branding, and appear on no other product's surface.

### AC: cross-listed-room-keeps-the-school-policy (verifies REQ:rooms-are-listed-school-branded-first)

**Scenario:** one engine, two shopfronts
**Given** a school that has opted in to cross-listing, and a hall whose policy requires approval and a deposit
**When** a local resident finds that hall on NoticeBoard.cc and books it there
**Then** the booking is created in the school's Space, requires the school's approval and the school's deposit, and the resident was told both before booking — not at submit.

### AC: hirer-is-not-a-school-member (verifies REQ:hire-is-the-same-surface)

**Scenario:** renting a hall does not open the school
*(Deliberately a negative. Whether a hirer sees a confirmation of their **own** booking is a scoped read of the school's Space by a non-member — the Window model's subject matter, not this Feature's. An earlier wording asserted it, quietly coupling this Feature to the capability it claims independence from.)*
**Given** an outside hirer who has booked a room
**When** their access is examined
**Then** they are not in the school Space's membership, and nothing about the school's timetable, roll or other bookings is readable by them.

## Architecture & Dependencies

- **The platform model** —
  [`backstage/RESERVATION-MODEL.md`](https://github.com/sneat-co/backstage/blob/main/RESERVATION-MODEL.md)
  and [ADR 0023](https://github.com/sneat-co/backstage/blob/main/docs/decisions/0023-reservation-model-shared-venue-rental-and-enrolment-policy.md).
  Enforcement is server-side in `calendarius/backend`, inside the transaction
  that writes the reservation. No schoolus backend code enforces any of it.
- **The first consumer's design** — `communitycentrum` decisions 0001–0005 and
  its `booking-policy` Feature, promoted to platform by its decision 0007.
  Reading them is the fastest way to understand what a school room *is*.
- **Eligibility inputs** — a student's date of birth and gender come from their
  Contactus contact (`DoB`, `Gender` on `ContactBrief`), read authoritatively
  inside the enforcement transaction. Neither is reliably populated today: `DoB`
  is optional with no default, and `Gender` is filled in as the string
  `"unknown"` at contact creation, so "missing" is the expected case rather than
  the exception. This is why `REQ:eligibility-is-honest` is written the way it
  is.
- **Groups** — [school-groups](../school-groups/README.md) supplies the
  `contact-group` constraint's values.
- **People** — [school-people](../school-people/README.md) is where a missing
  date of birth is added.
- **The enrolment form is Formius', not ours.** Backstage **FD13 part 2**
  (2026-09-02) gives the school an **enrolment data policy** — the minimum set of
  fields an enrolment requires, each needed *at booking* or *before the first
  occurrence*, set once for the school and overridable per class or session. The
  platform owns which **graph** fields it requires, because `DoB` and gender feed
  the eligibility gates; **Formius owns the form editor, the field definitions
  and the responses**, and a school's own questions ("which instrument, and how
  long have they played?") are authored there. This Feature specifies **no form
  builder**, and the school's settings screen for it is a Formius surface mounted
  in `schoolus`.
- **Independent of the Window model FOR ROOM HIRE; dependent on it for family
  enrolment** — [family-window](../family-window/README.md), over
  [`backstage/WINDOW-MODEL.md`](https://github.com/sneat-co/backstage/blob/main/WINDOW-MODEL.md).
  That capability governs scoped *reads* of the school's Space; this Feature is a
  policy-gated *write*. **An outside hirer never reads the school**, so the
  room-hire half stands alone and always will.

  The **family-enrolment half does not.** Backstage FD9/FD13 (2026-09-02) put the
  enrolment on the Window model's **Path B**: the school-side contact is minted
  and linked to the family record, and Path B's confirmation rides *this* model's
  `confirmationMode` — a link naming a contact the enrolment creates may confirm
  by policy, while one naming a pre-existing or already-held contact always goes
  to a human, whatever the class is set to. So the two capabilities are coupled
  at exactly one point, in exactly one direction, and that coupling is now
  written down rather than denied.

## Not Doing

- **Any backend code in this repo.** Design only, and the mechanism is not ours.
- **Deciding how a non-member's right to act for a subject is established, for a
  ROOM HIRE.** Backstage FD4 is **ratified in shape** — reservability is
  per-asset / per-happening / per-slot configuration, not a route property. A
  hall hirer books for themself and has no subject relation to establish, so
  room-hire bookings stay staff-mediated for now, and nothing in this Feature
  changes that.

  **Family enrolment is a different case and is no longer open.** The
  caller→subject link **is** answered for the family path by
  [`family-window#REQ:family-initiated-enrollment`](../family-window/README.md)
  and `WINDOW-MODEL.md` §3b — OQ6, ratified 2026-09-02: **both directions,
  contact linking, not codes.** Backstage **FD9** and **FD13** (both ratified
  2026-09-02) then specified the enrolment entry itself, and it is one path:

  > **A parent picks the person from their own family space — a family member, a
  > family contact, or themself — or adds someone new; the platform mints (or
  > reuses) a **school-side contact linked both ways** to that record, copies
  > exactly the fields this school's enrolment data policy requires, and the
  > reservation names the **school-side** record.**

  An enroller with no family space gets the same form with the pick step empty:
  the child is typed in and the school-side contact is created by the booking,
  with its provenance recorded. **A booking never attaches to a pupil the school
  already holds** — reaching an existing record is the contact-linking flow, and
  it always reaches a human. So the earlier statement that *"enrolments here are
  entered by staff … true for every consumer"* is **superseded**: it was written
  before FD9/FD13 and is now wrong rather than merely cautious.

  *(This is the edit the family-window plan schedules as **Task 31**; it is done
  by the PR that carries this change.)*
- **Taking money for a room hire.** A deposit is modelled as a *condition* on
  confirmation, satisfiable by an administrator marking it received; charging
  runs over the shared payment rail later. Note what is **not** deferred with it:
  under backstage **FD8** the administrator's act is itself a money fact and is
  recorded as an append-only entry on the reservation — no payrail reference, the
  named staff member as actor — so the pre-rail path is auditable from the first
  booking rather than retrofitted when charging arrives.
- **Waiting lists** for a full class. A real school need, and a fourth
  reservation state the platform has not specified.
- **A lettings marketplace of our own.** FD6 settles that reach beyond the
  school's own audience comes from an optional cross-listing to NoticeBoard.cc,
  not from `schoolus` building a directory.
- **The NoticeBoard.cc cross-listing surface itself**, which is
  `communitycentrum`'s to build. This Feature owns the school-side page and the
  opt-in.

## Open Questions

- **Should a school ever choose `charge-then-approve`?** Backstage FD7 is
  **ratified as configurable** per room / class / session, defaulting to
  `approve-then-charge`. The default is almost certainly right for a school: a
  term fee taken before a head of department has agreed a place turns every
  decline — and every unanswered request — into a mandatory refund. The open
  question is whether the school surface offers the choice at all, or quietly
  keeps the default.
- **Which staff may override a failed limit?** Backstage FD3 ratifies *that*
  an override exists and what it must record; *who* may perform it is still open,
  and for a school it is a safeguarding question rather than a permissions one —
  admitting an underage child to a class is not the same kind of act as
  approving a room booking.
- **How much approval load will a freshly imported roll create?** Under FD1 an
  age or gender limit escalates every enrolment whose subject data is missing,
  and a school roll imported without dates of birth makes that the majority case
  (platform §4.3). Backfilling `DoB` before launch is the difference between
  instant enrolment and a queue; this should be a migration task, not a
  discovery. A school is the consumer most likely to be asked
  this question by a family, and least able to answer it from engineering.
  **FD13 part 2 halves the problem without solving it:** a school that marks
  `DoB` required collects it from every *new* enrolment at the form, so the
  escalation load is bounded to the imported roll rather than growing with it.
  The backfill is still a migration task.
- **May a head of department override a failed age limit?** Admitting a
  nine-year-old to a 10+ class is a normal school act. Backstage FD3 decides
  whether the override exists and whether it is logged.
- **Which surface does a parent enrol from, and under whose branding?** The
  onboarding doctrine says school-branded first contact. The enrolment gate does
  not care; the funnel does.

---
*This document follows the https://specscore.org/feature-specification*

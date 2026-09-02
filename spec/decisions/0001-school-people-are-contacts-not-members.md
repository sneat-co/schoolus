---
format: https://specscore.md/decision-specification
status: Approved
---

# Decision: Students and parents are contacts, not Space members

**Status:** Approved
**Date:** 2026-09-02
**Owner:** alex
**Tags:** privacy,contactus,invitus,firestore-rules,scope
**Source Idea:** —
**Supersedes:** —
**Superseded By:** —

## Context

The obvious shape of School Portal v1 is the one the landing page already sells:
invite the teachers, invite the families, and give parents a portal where they see
their child's schedule. `sneat-club` ships exactly that chain in production —
`create_member` with a role, a personal invite link, a `/join/:spaceType` landing,
the claim, and a "not joined yet" badge that clears when the person arrives. Porting
it to a school looks like a half-day of work.

It is unsafe, and the reason is not visible from the frontend.

Two facts compose badly. The first is the deployed Firestore rule for space data:

```
match /spaces/{space}/{document=**} {
    allow list, read: if isSpaceItemGrantedToUser(database, space);
}
```

The grant reduces to
`request.auth.uid in get(/databases/$(database)/documents/spaces/$(space)).data.userIDs`
— membership of the Space, evaluated against a **flat list of user ids**, granting
read of the Space's **entire** document subtree. It has no notion of a role, a
relationship, or a per-collection scope.

The second is what accepting an invite does. In
`sneat-core-modules/invitus/facade4invitus/claim_personal_invite.go`:

```go
session.AppendSpaceUpdates(session.Space().Data.AddUserID(uid)...)
```

Claiming a personal invite appends the invitee's uid to `space.userIDs`.

Composed: **the moment a parent accepts an invite to a school, they can read every
class, every enrolment, every attendance record and every grade of every child in
that school** — directly from Firestore, with their own credentials, without the app
offering them a screen for it. Hiding the data in the UI changes nothing; the rules
are the boundary, and the rules say yes.

This is not hypothetical. `backstage`'s own `school-portal/school-portal-mvp` Feature
records it as its first Open Question, where a prior schoolus PR was flagged for
exactly this: direct browser Firestore reads that "bypass the role-scoped read
boundary required by `AC:parent-portal-scoping`". And `school-portal/roles-permissions`
states the requirement it would break in as many words:

> A parent or guardian MUST see only the students they are linked to via a contactus
> parent/guardian↔student relationship (their own children) and MUST NOT see any
> personal, academic, attendance, or medical data about students they are not linked
> to.

Meanwhile the platform read convention for signed-in apps is to read Firestore
directly rather than add server read endpoints. That convention is sound for
**staff**, who are entitled to see the whole school anyway, and precisely wrong for
parents and students. The convention and the portal ambition are in direct conflict,
and only one of them can ship now.

## Decision

**In v1, a student and a parent are a contactus *contact* — a record about a person —
and never a member of the school Space. Only staff are invited. There is no parent
portal and no student portal, and nothing in the product claims there is.**

## Rationale

The deciding consideration is that a UI is not an access-control boundary. Every
alternative that ships a parent portal now relies on the client not asking for data
the rules would hand over, and that data is a browser console away. In a product
holding children's records, that is not a risk to price — it is a defect to refuse.

The second consideration is that the staff-only product is not a consolation prize.
The person who registers a music school is the person who runs it, and their acute
pain is the roster and the timetable, not a parent login. Staff-only is the largest
*honest* product the deployed read path can carry, and it is a coherent one.

The third is that nothing built under this decision is thrown away. The contacts,
the roles, the parent↔child relationships and the groups are exactly the graph the
portals will read once a read authority exists. This defers the portals without
building a detour.

Concretely, the decision means: teachers, administrators and the owner are invited
and become Space members, which is correct because staff of a small academy are
entitled to see the school; students and parents are created as contactus contacts
carrying the role strings `student` and `parent`, with names, contact details and a
parent↔child link, but **no invite, no login and no uid in `space.userIDs`**; the
invite affordance appears only on staff surfaces; and the "not joined yet" badge —
meaningful for a staff member who has not yet claimed an invite — is not rendered for
students or parents, where it would imply a join that is never coming.

## Declined Alternatives

### Build the parent portal on server-side scoped read endpoints

The correct long-term answer, and the one `school-portal/school-portal-mvp` Open
Question 1 recommends. It lost *for now*, and only for now: it needs an authorization
port supplying the caller's contact id, parent↔child edges and teacher assignments,
plus new endpoints, which this stream is explicitly not adding. **This is committed and
gated on the access-model design, not deferred indefinitely** — v1's staff-only scope
is a sequencing decision about which piece lands first, not a decision that the family
window is optional.

Two of the pieces exist already, which makes the gate smaller than this decision's
first draft assumed. `GetContactBriefByUserID` resolves a signed-in user to their
contact, and `RelatedAsParent` / `RelatedAsChild` already model the parent↔child edge —
so the authorization port is assembly rather than invention. What genuinely does not
exist is the scoped read endpoint itself and a decision about its shape (scoped
snapshots, a live stream, or both, and what a denial looks like).

### Tighten the Firestore rules to be role-aware

Rules would have to read a membership record and per-document ownership on every read;
the current rule set is space-wide by construction and the schoolus documents carry no
owner field a rule could match. A rules-only design might be provable, but it is the
same architecture decision wearing different clothes, and it belongs to the platform
rather than to this repo.

### Give each family its own child Space and share the child's records into it

Rejected for v1, but on narrower grounds than this decision first claimed, and the
correction matters because a family Space is now a live option rather than a hypothetical.

The original reasoning said "cross-space sharing of a record is not a mechanism the
platform has". That is **overstated**. `ContactDbo` embeds `WithMultiSpaceContacts`,
which keys references by a space-qualified `SpaceItemID` of the form
`spaceID:contactID`, and `update_parent_contact.go` already calls the multi-space
`SetContactBrief(spaceID, …)`. The *model* supports a cross-space reference. What is
genuinely unproven is an **endpoint** that creates one across two Spaces, and
`GetRelatedContacts` does not traverse Spaces, so a parent in a family Space cannot
today reach their child's record in a school Space.

Note also that child Spaces are no longer spoken for as Groups —
[Decision 0002](0002-groups-are-school-level-groupings.md) was reworked and Groups do
not use them — so the "already taken" half of the original objection no longer applies
either. What remains is real and sufficient for v1: the linking endpoint does not
exist, the traversal does not exist, and inventing both to dodge a rules problem is
still the wrong order. It belongs in the access-model design, where "what crosses — a
brief or the full record — and who may link" can be answered deliberately.

### Invite the family with `MemberRole: "customer"` rather than as members

Not considered when this decision was first written, and it deserves to be, because it
is the smallest change with the largest effect. A founder ruling of **2026-08-19**
already added `InviteDbo.MemberRole` precisely so that "the invitee is added as a
customer, **never a member**", and `create_personal_invite.go` threads it through. The
claim path does not honour it for membership: `claim_personal_invite.go` passes the
granted role into the contactus record but then calls `AddUserID(uid)` **unconditionally**,
so a "customer" claim still lands the uid in `space.userIDs` and still gets
whole-subtree read.

So this decision's factual spine holds — today's invite path is unsafe for a family —
but its implied claim that *no* mechanism exists is wrong. One was designed weeks ago
and is most of the way built; the gap is a conditional around a single line. Two
consequences follow: any product already using customer invites has this leak today,
and the access-model work should start here rather than from scratch. It is a
`sneat-core-modules` change, not a schoolus one, which is why it is not v1.

### Ship the parent portal and rely on the UI not to show other children

Rejected outright. The data is readable with the parent's own credentials from any
browser console. Calling a UI an access-control boundary is the worst available option
here.

## Consequences at Decision Time

**Expected good.** v1 ships without a privacy defect and without waiting on an
architecture decision that has been open since the MVP Feature was written. The
surface it does ship has the clearest buyer in the segment.

**Expected costs.** The product is materially smaller than the landing page currently
promises, and the correction is visible: "parent portal, student portal and teacher
portal" is one of three headline sections on all four landing pages, so
[school-landing](../features/schoolus/school-landing/README.md) has to remove it. A
music school comparing School Portal against a competitor with a parent app will see
the gap. With the family window committed, this is a **sequencing cost rather than a
strategic concession** — the landing may say the portals are coming, because they are;
what it may not say is that they are here.

**A door deliberately left shut.** When portals are built, promoting a student contact
to a Space member must *not* reuse the existing claim path, because that path is the
one that grants whole-space read. The read authority has to land first.

**One asymmetry to watch — and it is a waived platform MUST, not a footnote.** A
teacher, once a member, can read the whole school including other teachers' classes and
every grade. For a six-teacher music school that is acceptable and matches how such a
school actually operates. It would not be acceptable at K-12 scale.

Stated plainly, because the first draft of this decision left it implicit: **this
decision knowingly ships against `school-portal/roles-permissions#REQ:teacher-scope`**,
a requirement in the platform's own Feature tree in `backstage`. A repo-local Draft
decision cannot waive a platform MUST — it can only record that it is being waived,
name the scope over which the waiver holds (a single-site academy with fewer than
roughly ten staff, where every member of staff is entitled to see the school anyway),
and say what discharges it. What discharges it is the same authorization port the
family window needs: once the caller's contact id, the parent↔child edges and the
teacher assignments are available server-side, teacher scoping is the same mechanism
pointed at a different question. **`backstage` must be amended to record this waiver**,
or the two trees quietly disagree and nobody upstream knows.

v1 is honest about being small; this is a place where "small" is load-bearing rather
than incidental.

## Observed Consequences

**2026-09-02, after the initial ship (PR #25) and its fix round.** The
staff-only surfaces named by this decision are built: Teachers/Students/
Parents as contacts (Task 6), staff-only invites (Task 7), the executable
staff-only guard (Task 14), the add-a-person flow over `create_contact`
(Task 13), and landing copy carrying no parent/student portal claim (Task 1).

- **The declared-scope half held; the runtime half initially did not.** Task
  14's guard test proves no route's *data* declares an `inviteRole` of
  `student` or `parent`, and that the learner-creation path calls
  `create_contact` and never `create_member` — exactly what this decision
  requires. An adversarial review (2026-09-02) found that was not the whole
  boundary: the `invite/:role` and `new-person/:role` route *params* were not
  constrained at runtime, so a hand-typed `/invite/parent` or
  `/new-person/pupil` URL could reach the shared invite page or write an
  unvetted role despite the declared data being clean — a gap between "the
  route table never offers this" and "the route can never be reached". Closed
  in the same fix round with `canActivate` guards
  (`role-param.guard.ts`) that re-check the actual URL param and refuse, plus
  a runtime navigation test that exercises the refusal rather than only the
  declared data.
- **The expected cost materialized as designed, not as a surprise.** Groups
  and Schedule are not part of v1's initial ship (deferred, Tasks 8/10/11),
  and the landing correctly marks family sign-in "coming soon" rather than
  "live" — the "materially smaller than promised" cost named above, visible
  on the shipped site rather than only in this document.
- **The door stays shut.** No parent or student has been invited or granted
  Space membership through any shipped path; nothing has yet exercised — or
  needed to exercise — the "door deliberately left shut" consequence above.

## Affected Features

- [schoolus](../features/schoolus/README.md)
- [schoolus/school-people](../features/schoolus/school-people/README.md)
- [schoolus/staff-invites](../features/schoolus/staff-invites/README.md)
- [schoolus/school-landing](../features/schoolus/school-landing/README.md)

How each is affected: `schoolus` takes its staff-only scope from this decision
(`REQ:staff-only-v1`); `school-people` drops the invite affordance and the pending
badge for students and parents; `staff-invites` restricts the invite chain to staff
roles; and `school-landing` removes the parent- and student-portal claims.

---
*This document follows the https://specscore.md/decision-specification*

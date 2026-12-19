---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: staff-invites

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/staff-invites?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/staff-invites?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/staff-invites?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/staff-invites?op=request-change) |
**Status:** Draft
**Date:** 2026-09-02
**Owner:** alex
**Source Ideas:** [school-portal](https://github.com/sneat-co/backstage/blob/main/spec/ideas/school-portal.md)
**Supersedes:** —

## Summary

Inviting a **teacher or administrator** into the school over the Invitus chain:
`create_member` with a role, a personal invite link, a `/join/company` landing, the
claim, and a "not joined yet" badge that clears when they arrive. Every screen in the
chain is the shared one from `@sneat/extension-contactus-ui`; School Portal supplies
only the role vocabulary and the routes. Students and parents are deliberately
excluded — see
[Decision 0001](../../../decisions/0001-school-people-are-contacts-not-members.md).

## Problem

A music school with four peripatetic teachers is not a single-user product. The owner
needs the teachers in, with their own logins, and the platform already has the whole
chain: create a member contact carrying a role, mint a personal invite link, land the
invitee on a preview page they can see before signing in, and link their account to
the waiting contact when they claim it. `sneat-club` runs all of it in production and
the invite pages themselves are product-neutral, published components — School Portal
would be re-implementing shared UI for no gain.

The problem worth stating precisely is the boundary. The same chain, pointed at a
parent, is a privacy defect rather than a feature, because claiming an invite calls
`AddUserID(uid)` and the Firestore rules then grant that uid read of the school's
entire subtree. So this Feature is as much about **who must not be invited** as about
who is.

A second, smaller problem: the invite link's `/join/:spaceType` segment must match the
product's actual space type. A school is a `company` Space, not a `club` — copying
`sneat-club`'s route verbatim would produce links nobody can land on.

## Behavior

### Staff only

#### REQ: staff-only-invites

An invite MUST be offerable only for staff roles — `teacher`, `administrator` — and
the invite affordance MUST appear only on the Teachers surface and on a staff member's
details page. No surface may invite a `student` or a `parent`, and no route may accept
those as an invite role.

This MUST be enforced by a test rather than by review — see
[schoolus](../README.md) `REQ:staff-only-is-executable`, whose guard asserts that no
route `data` in the app carries `inviteRole` of `student` or `parent`. The risk is
concrete rather than theoretical: the blueprint being ported sets `inviteRole` for
**players and parents** (`sneatclub-routing.ts:41-70`), so a faithful port of the
invite routes brings learner invites with it, and `create_member` force-appends the
platform `member` role to every contact it creates.

### The chain is the shared one

#### REQ: reuse-invite-chain

The implementation MUST reuse the published chain rather than reimplementing it:
`POST /v0/contactus/create_member` to create the member contact with its role,
`POST /v0/invites/create_invite_for_member` (or the get-or-reuse link helper) to mint
the personal invite, the shared `InviteMemberPageComponent` for the invite screen and
the shared `JoinSpacePageComponent` for the landing, and
`POST /v0/invites/accept_personal_invite` as the claim. School Portal MUST NOT author
its own invite or join screens.

### The join route matches a school's space type

#### REQ: join-route

The app MUST expose an **unguarded** `join/:spaceType` route mounting the shared join
page, so an invitee sees the invite preview before signing in. Invite links generated
for a school MUST use the school Space's own type — `company` — producing
`/join/company?id=<inviteID>#pin=<pin>`.

### Pending staff are visibly pending

#### REQ: not-joined-badge

A staff contact who has not yet claimed their invite MUST be marked "not joined yet"
in the Teachers list and on their details page, driven by the absence of
`IContactBrief.userID` (the published `isPendingMember` helper). The badge MUST NOT be
rendered on the Students or Parents surfaces, where no join is expected and the badge
would misinform.

### A staff member's page can re-issue the link

#### REQ: copy-invite-link

A staff member's details page MUST offer copying their personal invite link, reusing
the existing invite where one is outstanding rather than minting a second, so that
re-sending an invite over a different channel does not invalidate the first.

## Acceptance Criteria

### AC: teacher-invited-and-joins (verifies REQ:reuse-invite-chain)

**Scenario:** a teacher is invited and claims the invite
**Given** an administrator on the Teachers surface of a school Space
**When** they invite a teacher and the invitee opens the resulting link and signs in
**Then** a member contact with the `teacher` role was created via `contactus/create_member`, the link was minted via the invites API, the invitee saw the shared join page before signing in, and claiming linked their account to that contact.

### AC: join-link-uses-company (verifies REQ:join-route)

**Scenario:** the invite link lands on a route that exists
**Given** a school Space, whose type is `company`
**When** an invite link is generated
**Then** it is of the form `/join/company?id=<inviteID>#pin=<pin>` and that route resolves without an auth guard to the shared join page.

### AC: no-invite-for-student-or-parent (verifies REQ:staff-only-invites)

**Scenario:** learners cannot be invited
**Given** the shipped app
**When** its surfaces and invite routes are enumerated
**Then** no invite action exists on the Students or Parents surfaces and no invite route accepts `student` or `parent` as a role.

### AC: pending-staff-badged (verifies REQ:not-joined-badge)

**Scenario:** an unclaimed teacher is shown as pending
**Given** a teacher contact with no linked user account and a student contact also with none
**When** the Teachers and Students surfaces render
**Then** the teacher shows "not joined yet" and the student shows no such badge.

### AC: invite-link-is-reused (verifies REQ:copy-invite-link)

**Scenario:** copying a link twice does not mint two invites
**Given** a teacher with an outstanding, unclaimed invite
**When** an administrator copies their invite link again
**Then** the same invite is returned rather than a second one being created.

## Architecture & Dependencies

- **Ported from** — `sneat-club`: the `join/:spaceType` route in
  `apps/sneatclub-app/src/app/app.routes.ts`, the `invite/:role` route in
  `libs/extensions/sneatclub/runtime/src/lib/sneatclub-routing.ts`, and
  `copyInviteLink()` in
  `.../pages/contact/contact-details-page.component.ts`.
- **Shared components consumed** — `InviteMemberPageComponent` and
  `JoinSpacePageComponent` from `@sneat/extension-contactus-ui`; `InviteLinksComponent`
  and `isPendingMember` from the same package. Already a declared dependency at
  `^0.14.0`.
- **Platform endpoints (all confirmed registered)** —
  `POST /v0/contactus/create_member`, `POST /v0/invites/create_invite_for_member`,
  `GET /v0/invites/invite_link_for_member`, `POST /v0/space/join_info` (anonymous
  preview), `POST /v0/invites/accept_personal_invite`,
  `POST /v0/contactus/remove_space_member`.
- **Link shape** — built by `facade4invitus` as
  `https://{host}/join/{spaceType}?id={inviteID}#pin={pin}`; the pin travels in the
  URL fragment and therefore never reaches the server in a request line.
- **The claim's side effect** — `claim_personal_invite.go` calls
  `space.Data.AddUserID(uid)`, which is precisely why this Feature is staff-only.
- **CI** — `join/company` and the invite route must be added to the `prod-smoke.spec.ts`
  route walk; the join route is unguarded and so renders for an anonymous visitor.

## Not Doing

- **Mass invites** — `create_mass_invite` exists, but a school with four teachers does
  not need it and a shareable join-anyone link is the wrong default for a Space
  containing children's records.
- **Email delivery of invites** — v1 copies a link for the owner to send however they
  already talk to their staff. Delivery is a separate concern with its own
  deliverability tail.
- **Role editing after joining** — a member's role is set at invite time in v1.
- **Inviting students or parents** — excluded by Decision 0001, not by oversight.

## Open Questions

- **Which spaceus base role should a `teacher` receive?** The invite carries the
  contactus role string, but the member also lands with a platform role. Granting
  `contributor` versus `member` changes what they can write, and the mapping from
  school role to spaceus base role is specified in the platform's
  `school-portal/roles-permissions` Feature but not yet implemented anywhere.
- **Should a departing teacher be removed or archived?** `remove_space_member` exists
  and revokes access, but a teacher who taught last term should probably still appear
  against historical lessons. Archiving a contact and revoking membership are two
  different operations, and v1 has no opinion yet.

---
*This document follows the https://specscore.org/feature-specification*

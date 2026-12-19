---
format: https://specscore.org/plan-specification
status: Draft
---
# Plan: Family window v1

**Status:** Draft
**Source Feature:** schoolus/family-window
**Date:** 2026-09-02
**Owner:** alex
**Supersedes:** —

> **The source Feature was moved Draft → Approved on 2026-09-02** (via
> `specscore feature change-status`, never a hand-edited Status line). The approval is the
> **fourth pass of the adversarial review of 2026-09-02**, whose verdict on the three PRs
> carrying this design — `backstage` #311, `schoolus` #31 and `sneat-club` #42 — is
> **APPROVE** on all three. Passes 1 and 3 were REJECT; pass 3's merge-blocking finding
> (an `instant` policy letting a stranger attach to a pre-existing school-side contact)
> is closed by the rule this plan builds in Task 11, and pass 4's `sneat-club` finding is
> closed by commit `964dbb5`. This plan does **not** re-open the design. Where it
> disagrees with a document it says so and files an Open Question rather than deciding.

## Summary

How the family window — a parent seeing their own child's lessons on their own family
calendar, without ever becoming a member of the school's Space — goes from a merged
design to running code.

The capability is **platform-shaped and product-consumed**. Most of the work is not in
this repo: the Window record, the authority port and the grant paths are
`sneat-core-modules`; the projector is `calendarius`; the teacher card is
`contactus`. `schoolus` is the **first
consumer** and owns the surfaces, the scoped read endpoints and the funnel
instrumentation. Every task below names its repo in its title, because a plan that hides
a cross-repo dependency inside a task body is how a stream discovers on day three that it
cannot finish.

**Revised 2026-09-02 after an adversarial review, before any code was written** — fix round
1. The review returned REJECT on seven merge-blocking findings, every one a document defect
rather than a redesign, and the largest was that the plan's load-bearing sequencing
constraint inverted sixty-one seconds after the PR opened. Where a correction removes
something, the removal is recorded rather than quietly applied, because most of them are
things a reader who knows the earlier revision will ask about.

The plan is written **verify-first**. Section A states, for every step of
[`WINDOW-MODEL.md`](https://github.com/sneat-co/backstage/blob/main/WINDOW-MODEL.md)'s
delivery order, what is already on `origin/main` with file:line evidence and what is
genuinely absent. That section is not background: **delivery step 1 is shipped** and
Task 1 records it as complete, while steps 2 through 6 are, without exception,
**zero lines of code today** — verified by exhaustive grep, not by recall.

Two constraints shape the ordering more than anything in the design:

1. **Delivery step 1 is in production; this plan's backend is one release wave away.**
   `sneat-go` PR **#1038 merged at 2026-09-02T15:15:06Z** (`dd6af4b5`), `Go CI` went green
   and `Deploy to Cloud Run` **succeeded at 15:34:12Z**. `sneat-go` `origin/main`
   `go.mod` now reads `sneat-core-modules v0.69.4` (`:103`), `contactus/backend v0.3.0`
   (`:84`), `calendarius/backend v0.8.2` (`:78`) — and `schoolus/backend v0.1.3` (`:100`)
   **unchanged**, exactly as this plan predicted. **Both read gates are therefore closed in
   the deployed fleet.**

   That batch carried step 1 and **nothing of this plan**. What still holds the window
   surfaces is not a security gate any more — it is simply that the backend does not exist
   yet, and reaching it takes a **five-hop release wave** (Section F) ending in a second
   `sneat-go` pin bump. Do not let the two reasons merge: the first is satisfied, the
   second is not, and every frontend surface must ship an honest "not available yet" state
   until Task 32 turns it off.
2. **Nothing may be mocked.** Where a store does not exist — fees, documents,
   messaging — the surface says so and the endpoint is not written. That is why v1 ships
   **one** scoped read endpoint, not four.

## Approach

**First, believe the evidence rather than the document** (Section A, Task 1). The design
says step 1 is done; this plan re-derived that from `origin/main` and it holds, with one
correction to a factual claim the design makes about `calendarius` (Section A's *where
briefs are written* row, and Open Question 1).
Step 1 needs no code. What it still needs is the audit it defers — Task 2 — which is the
only part of step 1 that is genuinely outstanding.

**Then build the record before anything that reads it** (Tasks 3–8). The Window record,
the closed `scope` vocabulary, the authority port, the host-side index, the home-Space
mirror, the reconciliation pass and the Window's own `SpaceLinkAuthorizer`. These are
ordered by what depends on what, not by importance. Two of them exist because Option A —
the ratified way read gate 2 was closed — **left a debt**: a non-member claim now leaves
no trace whatsoever on the user record, so the mirror (Task 6) is the only way a holder
learns a window exists, and re-claim idempotence needs a key that is not
`GetUserSpaceInfoByID` (Task 9). Those are not conveniences; they are the price already
paid.

**Then the two ways a window starts** (Tasks 9–12, with Path A's parent half at 33). Task 9
is the **mint** and is relation-agnostic on purpose — everything downstream that creates a
Window goes through it, including Task 16's proof. Path A's parent case is Task 33. Path B is
contact linking — the founder was explicit that it *"should not involve codes"*. Task 11
is separated from Task 10 deliberately: it is the merge-blocking finding of the review's
third pass, and separating it turns *"policy may pre-authorise admitting new people, never
attaching to an existing record"* from a paragraph into a build failure. Task 12 is the
`restricted` lock, which is the one place a machine must **not** decide anything.

**Then declare the indexes, then write the projector** (Tasks 13–15). Task 13 comes before
Task 14 for a mechanical reason: `firestore.indexes.json` deploys on push to `main`, so an
index merged with its reading code is an index that does not exist yet when the code first
runs. The projector (Task 14) carries the privacy floor as **executable tests** — a test
that copies the source `related` map must fail — because that map holds the class roll and
copying it wholesale publishes one family's children to another.

**Then prove it at the smallest blast radius** (Task 16) before pointing it at a minor's
data (Task 17). This is the design's own sequencing, and it is the one place this plan
depends on a repo it does not own — so Task 16 is marked `blocked`, and Task 17 is the
gate every parent-path task now hangs from.

**Then the product** (Tasks 18–26, plus 31). The parent surfaces, read from the mirror; the
projection-target chooser inside School Portal's own branding; enrolment from the family's
own Space — preceded by Task 31, the small spec correction that stops it being built against
a stale REQ; the two revocations as two controls; the staff side; the one scoped read
endpoint that has a store behind it; and the teacher card.

**Then land it** (Tasks 27–30, 32): the five-hop release wave ending in a user-gated
`sneat-go` pin bump, the funnel instrumentation the doctrine requires from the day a bridge
ships, the gates, the spec-truth pass — and **Task 32, which turns the honest-unavailable
state off and walks the anchor requirement for real**. Nothing before Task 32 removes a
stub, and every frontend task in this plan auto-deploys to production on merge, so a plan
that never removed them would ship six permanently-stubbed surfaces to real users.

**A note on numbering, following this repo's own precedent** (see
`music-language-school-v1`'s note on Tasks 13–15). Task ids run `1..N` in document order,
so the tasks added after the first draft — **31** (correct the stale room-hire text),
**32** (un-stub and prove the anchor) and **33** (Path A's parent half) — are numbered last
and are **not** sequenced last. Task 31 runs **before Task 21**, which depends on it. Task
33 runs after Task 17. Task 32 runs after Task 27.

Likewise, several tasks carry **forward** `Depends-On` edges to Task 17: the
`parent`/`guardian` relation genuinely arrives late — the design's delivery step 5 orders it
after step 4's `self` consumer — and every task whose AC has a **child subject and an adult
holder** (10, 11, 19, 21, 33, and 12/22/23 transitively) must sit downstream of it or its AC
cannot pass. **Task 9 is deliberately not among them**, and that exception is load-bearing:
it is the *mint*, it is relation-agnostic, and putting it downstream of 17 produced a
deadlock no cycle check could see — Task 16 must prove the mechanism end to end, that needs
a minted Window, and 16 gates 17. Task 33 carries the parent half instead. The graph is the
sequencing; the numbers are the file's.

Three things are deliberately **absent** from the ordering. There is no Firestore
**rules** task — Section D shows why v1 needs no rules change against the rules as
deployed, and where the one platform defect it must route around is owned. There is no
money task — Section B says so explicitly. And there is no task that makes
`REQ:teacher-scope` work: it is waived, not satisfied, and Task 30 now records that waiver
in `backstage`, which is the repo that actually owns the REQ.

## Section A — Verify-first: what already exists on `origin/main`

Every row below was read from `origin/main` in the named repo on 2026-09-02, after
`git fetch`. Where a design claim did not survive checking, the correction is stated
rather than quietly applied.

| Delivery step | Already on `origin/main` | Must be built |
|---|---|---|
| **1a — read gate G1** (uid → `spaces/{S}.userIDs`) | **SHIPPED.** `sneat-core-modules` `invitus/facade4invitus/claim_personal_invite.go:393` gates the append on `grantsSpaceUserID` (`:322`), backed by `nonSpaceMemberRoles = {customer}` (`:308-310`). Commit `19efc25`, first tag **v0.65.22** | nothing |
| **1b — read gate G2** (`S` → `users/{uid}.spaceIDs`) | **SHIPPED AND DEPLOYED.** `claim_personal_invite.go:443` sets `registersSpaceOnUser := grantsSpaceUserID(...)`; `SetSpaceBrief` executes only inside that branch (`:459-469`, the call at `:468`) — skipped entirely, not partially suppressed. Test `TestCustomerClaimClosesTheSecondReadGate` at `claim_personal_invite_test.go:1045` (subtests `:1097`, `:1112`, `:1123`). Commit `66b305b`, **first tag v0.68.0** — confirmed with `git tag --contains 66b305b`. **Production**: `sneat-go` `origin/main` `go.mod:103` now pins **v0.69.4** (PR #1038, merged 15:15:06Z, Cloud Run deploy success 15:34:12Z) | nothing |
| **1c — B′, the unguarded cross-space ref write** | **SHIPPED.** `linkage/facade4linkage/caller_supplied_ref_guard.go:66` `ValidateCallerSuppliedItemRef`, `:89` `ValidateCallerSuppliedRelatedRefs`; refusals wrap `facade.ErrForbidden` → 403 (`:64-65`). Wired at `contactus/backend/facade4contactus/create_contact.go:285` (which calls the **RelatedRefs** form) and `calendarius/backend/facade4calendarius/happening_contact_space_guard.go:49`. Tags: core-modules **v0.69.0**, contactus **backend/v0.3.0**, calendarius **backend/v0.7.0** | nothing in code; same deploy gate |
| **1d — audit of uids already granted by a past `customer` claim** | **NOT RUN.** The design records it as blocked on an interactive `gcloud` reauth | Task 2 |
| **2 — Window record, index, port, mirror** | **NOTHING.** Exhaustive grep of `sneat-core-modules` for `WindowDbo`, `WindowAuthority`, `WindowsFor`, `windowus`, `dbo4window`, `facade4window`, `type Window`, and `find -iname '*window*'`: **zero hits**. The only occurrences of the word are prose comments citing this design (`claim_personal_invite_test.go:1106`, `caller_supplied_ref_guard.go:24,32`) | Tasks 3–7 |
| **2 — the Space↔Space edge** | **The primitive exists, unused.** `linkage/facade4linkage/space_links.go`: `SpaceLinkAuthorizer` interface `:41`, `SpaceLinkFacade` `:48`, `NewSpaceLinkFacade` `:53`, `Apply` `:66`, `ApplyTx` `:81`. Storage is the space module doc `spaces/{S}/ext/linkage` (`space_links.go:183` via `NewSpaceModuleKey`). Route `POST /linkage/apply_space_link` (`api4linkage/routes.go:11`). **Zero product consumers** fleet-wide. The only authorizer, `SpaceLinkOwnerAuthorizer` (`space_link_owner_authorizer.go:36`), requires `owner` on **both** endpoint Spaces (`:23`) | Task 8 — the Window's own authorizer. Reuse, but not free reuse |
| **3 — the projector** | **NOTHING.** `homeSpace` / `HomeSpaceID` grep to zero across `calendarius/backend`; `event_happening_projection.go` and `recurring_contract.go` are same-space DBO→contract mappers, not cross-space writers; the single `Window` occurrence is a forward-looking comment at `happening_contact_space_guard.go:22`. No projector exists | Tasks 14–15 |
| **3 — the projection target** | `spaces/{S}/ext/calendarius` = `CalendariusSpaceDbo` with exactly **one** field, `RecurringHappenings map[string]*CalendarHappeningBrief` (`dbo4calendarius/calendarius_space_dbo.go:28-30`). **Still no `singles` map** — re-verified, the only `singles` hits fleet-wide are local variables in two bot services. `CalendarHappeningBrief = HappeningBase + dbo4linkage.WithRelated` (`:10-13`); `HappeningSlot` embeds `WithRelated` too (`slot.go:13-18`) | the projector writes here |
| **3 — where briefs are written** | **16 statements across 12 files**, re-derived at `origin/main` = `1d5e121` = `backend/v0.8.2`: **5 whole-brief writes, 8 partial field-path writes, 1 partial delete, 2 whole-entry deletes.** The design's prose says "10 files" while **its own table enumerates 12**. Line numbers have drifted: `happening_create.go`'s write is at **`:156-157`**, not `:128-129` (nor `:142-143`, which an earlier revision of *this* plan asserted — that is a commented-out `panic` and a `tx.Insert`); `happening_contact_add.go` is `:153-160`. Shared fallback: `dal4calendarius/worker.go:90-99` in `RunHappeningSpaceWorker` (`:27-31`), 12 call sites in 11 files. **Partial writes:** `update_happening_texts.go:65,76`, `happening_cancel.go:109-113`, `happening_cancel_revoke.go:73-79`, `slot_delete.go:116-119,125-128`, `happening_slot_update.go:108-111`, `happening_contact_add.go:153-160`, `happening_contact_remove.go:107-115`. **Whole-brief writes also at** `event_happenings.go:508-510` (`syncRecurringEventBrief`, the eventus path) and `update_happening_texts.go:61` (lazy-creates an absent brief). **DELETES:** `happening_delete.go:33-34` and `delays4calendarius/happening_delays.go:54` | Task 15 must hook the **partial** paths **and both delete paths**, and must enumerate them from the code. **Corrections filed** as Open Question 1 |
| **3 — occurrence-level changes** | `HappeningAdjustment` / `SlotAdjustment` (`dbo4calendarius/adjustments.go:11-13`, `:32-35`) stored on `CalendarDayDbo` (`calendar_day.go:24`, `GetAdjustment` `:30`), written by `happening_cancel.go:122-178` and `happening_slot_adjust.go:54,122` | Task 15 |
| **3 — the enrolment handshake** | `WithConfirmationMode` (`auto` \| `manual`) exists at `dbo4calendarius/confirmation_mode.go:11-23`, embedded at `happening_dbo.go:28`, validated at `:57` — and **`grep "ConfirmationMode =="` returns zero hits**. It is stored and read by nothing | the Reservation model owns enforcement. See Open Question 2 |
| **4 — a `self` consumer proven end to end** | nothing, in any product | Task 16 |
| **5 — the `parent`/`guardian` relation** | nothing. `RelatedAsChild` (`contactus/backend/facade4contactus/get_related_contacts.go:15`) and `RelatedAsParent` (`:16`) exist, but `GetRelatedContacts` is single-space (`:37` strips the space prefix) | Task 17. Note §5's simplification: every edge the port reads lives inside the host Space, so no cross-space relation query is needed for v1 |
| **6 — scoped read endpoints** | nothing. `schoolus/backend/api4schoolus/routes.go:11-14` registers four POSTs and **no reads**. GET precedent for a scoped read exists in `invitus/api4invitus/routes.go:8-9` | Task 24 — one endpoint |
| **the teacher card** | **nothing copies a contact between Spaces.** `CopyContact` greps to zero across `contactus`, `sneat-ext-contracts` and `sneat-core-modules`. The carriers exist: `WithMultiSpaceContacts` (`sneat-ext-contracts/contactus/contactusmodels/briefs4contactus/with_contacts.go:71`), `SetContactBrief` `:108`, `AddContact` `:154`, keyed by `dbmodels.NewSpaceItemID` (`sneat-go-core/models/dbmodels/space_item_ids.go:14-16`) | Task 25 |
| **the `restricted` lock** | **nothing.** `contactus` greps to zero for `restricted`, `lock`, `Locked`, `staffOnly` | Task 12 |
| **schoolus frontend** | register wizard (sneat-specs decision 0006) at `apps/schoolus-app/src/app/app.routes.ts:46-91`; the **unguarded** invite landing `join/:spaceType` mounting the shared `JoinSpacePageComponent` at `:32-37`; space routes in `libs/extensions/schoolus/ui/src/lib/schoolus-routing.ts`; `NotBuiltYetPageComponent` at `libs/extensions/schoolus/ui/src/lib/pages/not-built-yet/not-built-yet-page.component.ts:91`; prod-smoke `ROUTES` at `apps/schoolus-app-e2e/src/prod-smoke.spec.ts:38-67` | Tasks 18–23, 29 |
| **schoolus backend** | module `github.com/sneat-co/schoolus/backend`; pins `sneat-core-modules v0.68.1` (`backend/go.mod:10`) — **already past v0.68.0**. `EnrolmentDbo`, `ClassDbo`, `AttendanceDbo`, `GradeDbo` each embed `dbmodels.WithSpaceIDs`. **No Go dependency on `contactus` or `calendarius` at all** — cross-references are bare string ids | Task 24 |
| **Firestore** | `sneat-firebase/firebase/firestore.rules`, 52 lines: G1 at `:25-27`, catch-all G2 at `:48-50`, helpers at `:3-8`, `:10-14`, `:16-20`. **No `allow write` anywhere** — every write is already server-side. `firebase/firestore.indexes.json`: **4** composite indexes, collection groups `happenings` and `qualificationStates` only | Task 13 — three new index entries. **Zero rules changes** (Section D) |
| **funnel** | `FC-school-portal-calendarius-01` is registered in `backstage/docs/architecture/funnel-map.md` as *planned*. That file states plainly: *"No channel is instrumented … including the `live` one."* No event-name convention exists anywhere | Task 28 — see Section E |
| **the analytics sink** | `IAnalyticsService.logEvent(eventName, eventParams?)` at `sneat-libs/libs/core/src/lib/analytics.interface.ts:14-30`, with the `AnalyticsService` injection token at `:32-34`; already injected across `@sneat/auth-core` and `@sneat/auth-ui` | Task 28 reuses it — no new transport |

## Section B — What is deliberately not in v1, and why

| Not in v1 | Why |
|---|---|
| **Money, in every form** | No wallet, no settlement, no ledger, no `paymentus` rail, no charge and no refund. The `billing` scope value exists in the vocabulary and the authority port denies it, because there is no fee store to read. **No money-shaped field crosses the projection either**: `Prices` and `WithSlotPricing` are out of the v1 allow-list and arrive with bridge 3 (Task 14's own reasoning — they are the family budget's raw material, and bridge 3 is not in v1). **The fleet's 100%-coverage money gate therefore does not apply to any task in this plan**, and this row exists so a reviewer does not have to infer that. |
| **`billing` and `documents` endpoints** | Nothing stores a fee or a document anywhere in the slice School Portal composes. Writing the endpoints would be writing fixtures. The scope values stay in the closed set so the vocabulary does not have to change later; the surfaces say "not available yet". |
| **`REQ:teacher-scope`** | Waived, not satisfied, and the waiver is now explicit. A teacher is staff, staff are in `spaces/{S}.userIDs`, and G1 grants them the whole subtree. An authority port constrains a server endpoint; it cannot constrain Firestore. Satisfying it is a separate capability with its own price. |
| **Single (non-recurring) happenings** | `CalendariusSpaceDbo` has no `singles` map (re-verified). A trial lesson, a one-off masterclass and every room booking therefore have nowhere to land on a family calendar. This structurally excludes the rooms-rental requirement from the projector. Platform Open Question 4. |
| **Click-through on a projected lesson** | The family app renders from the brief map; no local happening record exists behind it. Writing a shadow record doubles the write and the erasure surface. |
| **Family-side calendar sharing** (platform §3c Path 2) | A parent sharing their child's *full aggregated* calendar from their own Space is not School Portal's to build, carries no school involvement, and the `restricted` lock cannot reach it. It belongs to the family-identity direction. |
| **A student portal** | Same mechanism with `relation: self`, but a separate surface with its own consent questions. Task 17 builds the *consent* half that AC `a-student-taking-control-sees-and-can-revoke-holders` needs; the student's own product surface is not v1. |
| **Portal messaging** | The **identity-only** teacher tier depends on it — a family holding a name-and-role-only card has exactly one route to that teacher — so that tier MUST NOT ship in v1. Task 25 builds `direct` and `front-office` and refuses to configure `identity-only`. |
| **A generalised projector** | This is the *calendarius* projector. Bridges 2, 5, 6 and 7 are the same cross-space shape and are carried by nothing here. A reader should not conclude the funnel is unblocked. |
| **Relaxing the sibling friction** | Enrolling a second child names a pre-existing parent contact and therefore always goes to a human, even at an `instant` school. This reads backwards and will be reported as a bug. It is not one, and Task 11 must not "fix" it — every ergonomic shortcut (matching on email, exempting a caller who already holds a Window) is caller-influenced and re-opens the escalation. The friction is removed at the *approval step*, not in the rule. |

## Section C — Reuse ledger

| Capability | Reused mechanism, verified | Gap |
|---|---|---|
| Space↔Space edge | `linkage` `SpaceLinkFacade` (`space_links.go:48`) + its pluggable `SpaceLinkAuthorizer` (`:41`) — **first product consumer** | the only shipped authorizer demands `owner` on both Spaces; the Window needs its own (Task 8) |
| Non-member claim | `invitus` `ClaimPersonalInvite` (`claim_personal_invite.go:64`), `InviteDbo.MemberRole` (`dbo4invitus/invite_dbo.go:68`), routes at `api4invitus/routes.go:7-12` | the claim must additionally mint a Window, and needs a new idempotence key (Task 9) |
| Cross-space linked contacts | `WithMultiSpaceContacts` + `SetContactBrief`/`AddContact` taking `spaceID` as a parameter (`with_contacts.go:71,108,154`); `{spaceID}_{contactID}` via `NewSpaceItemID`; `…@{spaceID}` refs via `coretypes.NewFullItemRef` | the cross-space form is **unexercised**, and reading such a link back is new code — `GetRelatedContacts` strips the space prefix (`get_related_contacts.go:37`) |
| Guarding caller-supplied refs | `ValidateCallerSuppliedItemRef` / `…RelatedRefs` (`caller_supplied_ref_guard.go:66,89`) | none — but note the guard is **provenance-scoped**, so the server-side Path B flow may legitimately write foreign refs the request boundary refuses (Task 10) |
| Calendar briefs | `CalendarHappeningBrief`, the `related` key form, and `dal4calendarius/worker.go:90-99`'s whole-brief fallback | the projector must write the **whole** brief every time — an obligation inherited from the participant-loss defect fixed in `backend/v0.6.17` |
| Scoped read endpoint precedent | `yardius` ships one for exactly this reason; `invitus/api4invitus/routes.go:8-9` shows the GET form in-fleet | none |
| Register / claim frame | schoolus's own unified wizard, sneat-specs **decision 0006**, `app.routes.ts:46-91`; the unguarded `join/:spaceType` at `:32-37` | the target chooser is a new step inside an existing, already-unguarded frame (Task 19) |
| Honest-unavailable UI | `NotBuiltYetPageComponent` (`not-built-yet-page.component.ts:91`), already routed for `schedule` | none — reuse it verbatim rather than inventing a second empty state |
| Window-holder posture | `sneat-club` commit `964dbb5`: *"Guardians are window holders (e.g. linked contacts with guardian role)"*, recorded in `backend/const4sneatclub/module.go` | none. Read its dual-role caveat before Task 17: a parent who also coaches is a member, and **the member half swallows the Window** |
| Analytics | `IAnalyticsService.logEvent` (`sneat-libs/libs/core/src/lib/analytics.interface.ts:14-30`) / the `AnalyticsService` token (`:32-34`) | no funnel **event names** exist fleet-wide (Section E) |
| Go tests | `sneatcoretesting.NewMemoryDB()` (`sneat-go-core/sneatcoretesting/memory_db.go:37`), already used in this repo at `backend/facade4schoolus/create_class_test.go:28` | none |

## Section D — Firestore: three disjuncts, not two; and indexes before readers

### The read path, enumerated in full

An earlier revision of this section argued from **two** grants and concluded "no rules
change, structurally rather than by luck". The conclusion survives; the argument did not,
and the gap was the most dangerous kind — a security claim that named the wrong field.
There are **three** disjuncts, and both gates begin with the same one
(`sneat-firebase/firebase/firestore.rules`, 52 lines, content unchanged since `ea64a56`):

| # | Disjunct | Where | Grants when |
|---|---|---|---|
| **D1** | `isGrantedToUser()` | `:3-8`, called first by **both** gates (`:11`, `:17`) | `resource == null` **or** `resource.data == null` **or** the doc's own `userIDs` contains the uid |
| **D2** | the space `get()` | `:12`, inside G1 (`match /spaces/{space}/{document=**}`, `:25-27`) | the uid is in `spaces/{S}.userIDs` |
| **D3** | the `spaceIDs` hasAny | `:18`, inside G2 (catch-all `match /{document=**}`, `:48-50`) | the doc's `spaceIDs` intersects `users/{uid}.spaceIDs` |

**D1 is the one the design never names, and it is a disjunct of both gates.** A Window
record carrying a `userIDs` array with the holder's uid is readable by that holder even
though they are absent from `S.userIDs` (D2 shut) and the record has no `spaceIDs` (D3
shut). This is not hypothetical: `dbmodels.WithUserIDs`
(`sneat-go-core/models/dbmodels/with_user_ids.go:11`) is a first-class platform mixin, the
exact sibling of `WithSpaceIDs`, and Task 3 stores a *"holder contact (carrying `userID`)"*
— so `userIDs: [holderUID]` is precisely what an implementer reaches for. Task 24 already
names this gate as an available mechanism (G3); the invariant must name it as a prohibition.

**So the invariant is: the serialised Window record carries neither `spaceIDs` nor
`userIDs`, and embeds neither mixin.** Task 3 asserts it by enumerating the serialised keys
against an expected set, not by checking two field names — so the next mixin someone embeds
is caught too.

With that, the read path is closed by construction, and every document a holder must read
lives in a Space they are already a member of:

- the **mirror** at `spaces/{F}/ext/windows/…` — the holder is a member of `F`, so D2 grants;
- the **projected briefs** at `spaces/{F}/ext/calendarius` — same Space, same grant, which
  is precisely why projection was chosen over live cross-space reads;
- the **Window record** at `spaces/{S}/ext/windows/windows/…` — read by school **staff**
  via D2; denied to the holder because D1, D2 and D3 are all shut for them.

Writes need no rules work either: the deployed rules contain **no `allow write` clause at
all** (6 `allow` statements, all `read`/`list`), so every mutation in this plan is
authenticated HTTP by construction.

### The existence oracle: a platform defect this plan must not walk into

`isGrantedToUser()` line `:4` returns **true for a non-existent document, before any
`request.auth` test**. Under the `:48` catch-all, a `get()` on a path that does not exist is
therefore **allowed** (empty snapshot) while an existing document at the same path is
denied. That is a database-wide, unauthenticated document-existence oracle.

**It is pre-existing and not this plan's to fix** — the rules content has not changed since
2024 — and a **separate, founder-dispatched security lane owns it**. This plan **references
that lane and depends on nothing from it**: as of this writing no rules-content change
exists on `sneat-firebase` `origin/main` or in any open PR there (the recent work,
`8ab8eb3` *"ci: gated Firestore rules deploy + live-vs-declared drift check"*, is the
delivery mechanism, not the fix). So the plan must be safe **against the rules as deployed
today**.

What this plan must therefore not do is mint documents whose **bare existence** is
sensitive at a **guessable** path. Two of Task 3's would have been:

- `spaces/{S}/ext/windows/windows/{windowID}` with `windowID` deterministic from
  `(subjectContactID, holderContactID)` — probing it answers *"does this adult hold a window
  over this child?"*;
- `spaces/{S}/ext/windows/subjects/{subjectContactID}` — a **bare contact id**, so probing it
  answers *"does this child carry a safeguarding lock?"*.

Both are exactly the disclosure `#ac:parent-cannot-reach-another-family` exists to prevent,
and Task 4's byte-identical-refusal rule protects only the server endpoint. Task 3 therefore
gives the **subject-state document an unguessable id** with `subjectContactID` as an indexed
field (index 2 already serves that query), and keeps the deterministic `windowID` — whose
existence leaks a relationship but not a safeguarding status — only because re-grant
idempotence needs it, recorded as Open Question 9 rather than assumed acceptable.

> **Checkpoint, not a prohibition.** If any task finds it needs a rules change, that is a
> **founder checkpoint and cannot ride a merge**: `deploy-firestore-rules.yml` is
> `workflow_dispatch`-only with a `dry_run` input **defaulting to `true`**, so a human must
> dispatch it and explicitly turn the dry run off. Raise it; do not design around it.

### Indexes: declared before the reading code, in a separate merge

*(A naming hazard, now mostly historical: this plan used "index" in two unrelated senses.
The design's sense — a **host-side denormalised brief cache** on a contact — was Task 5's,
and Task 5 is superseded, so only one sense is left. This section's is a **Firestore
composite index**, which `WINDOW-MODEL.md` never mentions at all.)*

`sneat-firebase`'s `deploy-firestore-indexes.yml` fires on push to `main` filtered to
`firebase/firestore.indexes.json`, so an index merged **with** its reader is an index that
does not exist when the reader first runs. Task 13 lands first, alone. Three composite
entries, all `queryScope: COLLECTION` on collection group `windows`:

| Query | Fields | Read by | Composite genuinely required? |
|---|---|---|---|
| the caller's active windows in this school | `holderUserID` ASC, `status` ASC | `WindowsFor` (Task 4) | **probably not** — pure equality conjunction, servable by single-field index merging |
| every holder of one subject | `subjectContactID` ASC, `status` ASC | the lock's per-holder review (Task 12), erasure fan-out (Task 7) | **probably not** — same shape |
| the school's pending grant queue | `status` ASC, `grantedAt` ASC | staff approval surface (Task 23) | **yes** — equality plus `orderBy` on a different field |

The last column is new and it matters: declaring an index a query never matches is not free,
and this very file is the proof. Three of its four existing composite entries are keyed on
`teamIDs` / `teamDates` — field names the fleet has since renamed — so
`firestore.indexes.json` already carries **dead indexes no query matches**. Task 13 therefore
verifies each declared `fieldPath` against Task 3's actual Firestore struct tags, and drops
any entry index merging already serves.

The mirror's own client query is a single `where('status','==','active')` in the family
Space and needs no composite entry. **If Task 6 adds a second predicate or an `orderBy`, its
index is Task 13's to declare first** — that is the rule, not a preference.

## Section E — Funnel instrumentation

This Feature is funnel channel **`FC-school-portal-calendarius-01`**, and bridge **1** of
the nine value-first bridges in
[`ECOSYSTEM-FUNNEL.md`](https://github.com/sneat-co/backstage/blob/main/ECOSYSTEM-FUNNEL.md)
— *"calendar identity: your school calendar **is** your personal sneat.app calendar"*. The
[funnel map](https://github.com/sneat-co/backstage/blob/main/docs/architecture/funnel-map.md)
already carries the channel row and the other four school-portal channels; this plan
**references** them and duplicates none.

Two findings shape Task 28, and the second is the awkward one:

1. The doctrine's measurement vocabulary is fixed. A **bridge** is measured
   `offered → taken → retained` — that is the triple this channel uses. *(The sibling
   **hand-off** vocabulary is four-stage in ADR 0021 §6 —
   `offered → opened → converted-on-this-flow → converted-later-elsewhere` — and appears
   compressed to three at `funnel-map.md:310-314`; an earlier revision of this plan quoted
   the compressed form as if it were the ADR's. It does not affect the bridge triple, which
   is what this plan uses.)*
2. **No event-name convention exists anywhere in the fleet, and no channel is
   instrumented** — the funnel map says so in as many words. So Task 28 must *name* the
   events rather than adopt a naming scheme, and it must do so in a form the other eight
   bridges can reuse without a second taxonomy.

The names, therefore, put the **stage** in the event and the **channel** in a parameter,
which keeps every event name inside Firebase Analytics' 40-character limit and lets one
dashboard serve every bridge:

| Event | Fires when | Parameters |
|---|---|---|
| `funnel_bridge_offered` | the projection-target chooser is shown (Path A, Task 19), or a family-initiated enrolment names a home Space (Path B, Task 21) | `channel: FC-school-portal-calendarius-01`, `path: A\|B` |
| `funnel_bridge_taken` | a target Space is chosen **and** the first projection for that window is written | same |
| `funnel_bridge_retained` | the holder opens the family calendar in sneat.app with at least one projected lesson on it, at least 7 days after `taken` | same |

`retained` is measured in **sneat.app**, not here, and this plan does not own that repo.
Task 28 emits `offered` and `taken` and files the `retained` half as Open Question 7 rather
than claiming a bridge is measured when two thirds of it is.

Two further things "instrumented" requires and emitting does not supply. **`channel` and
`path` must be registered as GA4 custom dimensions** before either is queryable — an event
with unregistered parameters is recorded and invisible, which is the worst of both. And the
convention itself has to live somewhere the other eight bridges will look: Task 30 adds it
to `backstage/docs/standards/funnel-channels-format.md`, because a fleet-wide convention
recorded only in a `schoolus` plan is not one.

## Section F — Release order

Four hops, provider-first. Task 27 walks it; it is stated here because three separate
streams (core-modules, calendarius, contactus) each need to know where they sit before they
start, and a release order discovered at integration time is a release order discovered too
late.

```
sneat-core-modules (vX)
        ↓
   ┌────┴────┐
calendarius  contactus          ← independent of each other, may run in parallel
(backend/vX) (backend/vX)
   └────┬────┘
        ↓
schoolus/backend (backend/vX — auto-tagged by backend-ci.yml)
        ↓
sneat-go (go.mod, user-gated)  →  Cloud Run
```

**Hop 1 was removed on 2026-09-02** when Task 5 was superseded: `sneat-ext-contracts` was
in this train only to carry that task's `ContactBrief` field, and nothing else in this plan
needs a contracts change. Three bumps are now manual; `schoolus/backend`'s tag is cut
automatically on merge to `main`
(`.github/workflows/backend-ci.yml:64-73`, `strongo/cicd` with `tag_prefix: backend/v`).
The fleet has a dedicated discipline for this shape — provider-first release waves — and
this is one.

## Tasks

### Task 1: `sneat-core-modules` — delivery step 1 is shipped

**Id:** task-1
**Verifies:** schoolus/family-window#ac:claiming-a-parent-invite-grants-no-space-read
**Depends-On:** —
**Status:** complete
**Size:** S

No code. This task exists so the plan records the verification rather than inheriting the
design's word for it, and so a later reader can tell "already true" from "assumed true".

Both read gates and prerequisite B′ are closed in the libraries, at the evidence in
Section A rows 1a–1c. The Option A gate was independently re-derived here:
`git tag --contains 66b305b` returns `v0.68.0` first, and `SetSpaceBrief` at
`claim_personal_invite.go:468` sits inside the `if registersSpaceOnUser` branch opened at
`:459`.

> **The AC is satisfied in the library AND in production, as of 15:34:12Z on 2026-09-02.**
> An earlier revision of this plan said the opposite, and was overtaken by events sixty-one
> seconds after the PR opened: `sneat-go` PR #1038 merged at 15:15:06Z (`dd6af4b5`) and
> Cloud Run deployed it at 15:34:12Z, so `go.mod:103` now pins `sneat-core-modules
> v0.69.4`. A `customer` claim in the deployed fleet no longer opens either gate.
>
> **This removes one reason to hold the window surfaces and not the other.** The remaining
> hold is Task 32's: the backend does not exist yet. Do not read "step 1 is deployed" as
> "a window surface may ship".

### Task 2: Operations — audit the uids a past `customer` claim already granted

**Id:** task-2
**Verifies:** schoolus/family-window#ac:claiming-a-parent-invite-grants-no-space-read
**Depends-On:** —
**Status:** blocked
**Size:** S

Closing a gate does not un-grant what it granted. Enumerate every `users/{uid}` whose
`spaceIDs` contains a Space the user reached through a **non-member** invite claim, and
decide per uid whether to strip the entry.

Blocked on an interactive `gcloud` reauth, which is why the design still lists it as
outstanding. It is genuinely independent of every other task and should not be allowed to
disappear behind them: the fix stops new holes, and this closes the old ones.

### Task 3: `sneat-core-modules` — the `windowus` Window record and the closed `scope` vocabulary

**Id:** task-3
**Verifies:** schoolus/family-window#ac:two-guardians-can-hold-one-student
**Depends-On:** 1
**Status:** in_progress
**Size:** M

A new `windowus` module: `dbo4windowus`, `dal4windowus`, `const4windowus`. The record at
`spaces/{S}/ext/windows/windows/{windowID}`, `windowID` **deterministic from
`(subjectContactID, holderContactID)`** so a re-grant is an upsert and several holders for
one subject coexist without collision. Five parts — host Space, subject contact, holder
contact (carrying `userID`), `relation`, `homeSpaceID` — plus `scope`, `status`
(`pending` / `active` / `suspended` / `revoked`) and the audit (`grantedAt`, `grantedBy`,
`expiresAt`).

`scope` is a **closed** five-value set — `calendar`, `attendance`, `assessment`, `billing`,
`documents` — and an unknown value must **fail closed** at parse, not be tolerated. Only
`calendar` is a projection scope; every other value gates an endpoint and nothing else, so
adding a scope can never silently start copying data into a family Space.

Three assertions belong in this task's tests, not in a review comment:

1. **The serialised record carries neither `spaceIDs` nor `userIDs`, and embeds neither
   `dbmodels.WithSpaceIDs` nor `dbmodels.WithUserIDs`.** Both matter, and an earlier
   revision of this plan named only the first — which was the wrong test for its own
   invariant. `isGrantedToUser()` (`firestore.rules:3-8`) is a disjunct of **both** gates
   and fires on a document's own `userIDs`, so a `userIDs: [holderUID]` array — the
   idiomatic thing to reach for, given this record stores a holder contact carrying a
   `userID` — reopens the read path with `S.userIDs` and `spaceIDs` both shut. See
   Section D. **Assert by enumerating the serialised keys against an expected set**, not by
   checking two names, or the next embedded mixin walks straight through the test.
2. **An unrecognised scope string is refused**, with the refusal covering both the parse
   and the authority check.
3. **No document this task mints is addressable by a guessable id whose bare existence is
   sensitive.** `firestore.rules:4` returns true for a *non-existent* document before any
   auth check, so an unauthenticated `get()` distinguishes "exists" from "does not exist"
   database-wide.

Also here: the per-subject state document — the seat the `restricted` lock (Task 12) fills.
It is host-side authoritative state like the windows themselves, and hangs off the
**subject** rather than one relationship, because it is a statement about the child.
**It must NOT live at `spaces/{S}/ext/windows/subjects/{subjectContactID}`**, which an
earlier revision proposed: a bare contact id is guessable, and under the oracle above
anyone holding one could probe, unauthenticated, whether a given child carries a
safeguarding lock. Give it an **unguessable id** with `subjectContactID` as an indexed
field — Task 13's second index already serves that lookup — or keep the lock inside a
record the reader is already entitled to. Do not rely on the platform oracle being fixed
first (Section D: a separate founder-dispatched lane owns it, and nothing has landed).

Tests use `sneatcoretesting.NewMemoryDB()` (`sneat-go-core/sneatcoretesting/memory_db.go:37`),
whose strict Firestore profile fails a transaction that reads after its first write — so
**hoist every read above every write**, as `linkage/facade4linkage/space_links_test.go:202`
does.

### Task 4: `sneat-core-modules` — the `WindowAuthority` port, `self` relation only

**Id:** task-4
**Verifies:** schoolus/family-window#ac:parent-cannot-reach-another-family
**Depends-On:** 3, 13
**Status:** in_progress
**Size:** M

`WindowsFor(hostSpaceID, callerUserID) -> []Window`, one port with four callers: the
projector, the scoped endpoints, the host product's UI, and external-tutor scoping. It is
**assembly, not invention** — `GetContactBriefByUserID` resolves the caller's contact and
every edge it reads lives inside the host Space, so no cross-space relation query has to
exist for v1.

Non-negotiable, and each one is a test:

- **Scope is derived server-side.** A client-supplied contact, student or class id is a
  **filter** intersected with what the caller's windows permit — never an authority. An id
  outside the set is **refused**, not silently emptied.
- **Refusals are `403`** (`facade.ErrForbidden`), never `401` — a 401 signs SPAs out on
  what is really a policy refusal.
- **Refusals are uniform.** "No such student" and "not your student" must be
  byte-identical responses. The difference is an enumeration oracle over the school roll,
  and that is the whole point of the AC.
- Every read path consults the **record**, never the index or the mirror, before
  disclosing anything — so a stale derived copy can cause a missing display, never an
  unauthorised one.

`self` relation only at this stage. Depends on Task 13 because it introduces the
`holderUserID` + `status` query.

### Task 5: ~~`sneat-ext-contracts` + `sneat-core-modules` — the host-side index~~ SUPERSEDED

**Id:** task-5
**Verifies:** schoolus/family-window#ac:enrolment-appears-on-the-family-calendar
**Depends-On:** 3
**Status:** aborted
**Size:** M

**Superseded 2026-09-02, on the wave-1 code review's recommendation. Nothing is built for
it, and nothing else in this plan waits on it.**

It proposed a minimal `{homeSpaceID, status}` **list** on the subject's contact brief in
`spaces/{S}/ext/contactus`, on `briefs4contactus.ContactBrief` in `sneat-ext-contracts`, for
exactly one reason: the projector must answer *"who wants this happening?"* at write time,
and that document is already loaded in the transaction — so the index would cost **zero
extra reads**.

That property is real. It is not worth its price, for three reasons:

1. **The index it would replace already exists and is already deployed.** Task 13 declared
   `collectionGroup: "windows"` with `subjectContactID ASC, status ASC` — precisely the
   projector's query — and merged as `sneat-firebase` `d8dd14e`. The projector pays **one
   query per projected happening** instead of zero reads. That is the correct price for not
   parking extension-owned state in a cache another module rebuilds wholesale.
2. **It deletes a cross-repo release hop.** The field lived in `sneat-ext-contracts`, which
   Section F calls **hop 1** of the release train. Dropping the field drops the hop, and
   Section F is amended accordingly.
3. **It would have re-shipped the participant-loss bug class** this plan's own reuse ledger
   cites as precedent. `contactus` rebuilds the space-level brief **wholesale** from a
   Go-typed in-memory map, so any field it does not model is dropped on read and erased on
   write — and `create_contact.go:261,264` writes the **bare `contacts` field** with the
   whole map, so one contact creation erases an extension-owned brief field for **every
   contact in the space**. `ContactBrief` carries no opaque extension map anywhere in it or
   its ancestors, so there is nowhere for extension state to survive a typed round trip
   regardless of write shape. *(That defect is being fixed separately in `contactus` —
   field-path brief writes — by its own lane. This task does not wait on it and does not
   come back if it lands: reason 1 stands on its own.)*

**What Task 14 does instead:** query the `windows` collection in the host Space for
`subjectContactID == …` and `status == active`, through the authority port, once per
projected happening. Task 14's `Depends-On` drops 5 and keeps 4.

### Task 6: `sneat-core-modules` — the home-Space mirror and the `suppressed` flag

**Id:** task-6
**Verifies:** schoolus/family-window#ac:holder-can-stop-the-projection
**Depends-On:** 3
**Status:** in_progress
**Size:** M

The mirror in the holder's home Space, carrying enough to render the parent's index
surface without any endpoint: the host Space's id and display title, the subject's display
name, the granted scope, the status, and a `suppressed` flag.

**Fix the path here — the design never states one.** `WINDOW-MODEL.md` gives
`spaces/{S}/ext/windows/windows/{windowID}` (`:512`) and the subject-state document
(`:531`) but describes the mirror only functionally (`:498-500`), and Section D's read-path
argument depends on where it lands. Land it under `spaces/{F}/ext/windows/…`.
**Do not name its last path segment `windows`**: that would put mirrors and host records in
one Firestore collection group, so Task 13's three composite indexes would silently cover
both, and a query intended for one would match the other. Use a distinct segment — `grants`
— and say so in the task body when it is chosen.

**This is Option A's debt coming due.** Because a non-member claim now leaves no trace on
the user record, the mirror is the **only** way a holder learns a window exists. It is a
required component, not a convenience, and a build that defers it ships a grant nobody can
see.

`suppressed` is the *stop the projection* control (Task 22): the holder sets it, the
projector reads the mirror before writing, and **no family-side actor ever writes into the
host Space** — which is what keeps security-floor item 8's closed set of privileged
cross-space writers unamended.

Two properties this task must establish, both of which read as UI concerns and are not:

- **Only the window's holder may set `suppressed`** — one specific contact, not "anyone in
  the family Space". A family Space may contain an ex-partner or a lodger; the privacy
  floor already warns they can *see* the projected schedule, and they must not be able to
  cut the holder off from it.
- The mirror is **client-Firestore readable** by family members through the existing G1
  grant, with **no rules change** (Section D). Prove it with a read, not an argument.

### Task 7: `sneat-core-modules` — reconciliation and the erasure fan-out list

**Id:** task-7
**Verifies:** schoolus/family-window#ac:ending-the-grant-denies-everything
**Depends-On:** 6
**Status:** planning
**Size:** M

One component serving two obligations, which is why it is one task rather than two.

**Convergence.** Three copies of the same fact need one rule. The host record is the single
writer of truth; index and mirror are derived; the write order is fixed **record → index →
mirror**, so a failure after the record commits leaves derived copies stale rather than
leaving a phantom grant. A reconciliation pass rebuilds index and mirror from the records.

**Erasure.** Projections are copies in Spaces the host does not control, so a GDPR Art. 17
request must fan out to every home Space the subject was ever projected into — and the
Window record is the only list of where the copies went. The same traversal serves both,
which is the argument for building it once, here, rather than discovering it during an
incident.

*End the grant* is defined here too: status → `revoked`, **all** projections deleted **and**
scope emptied so every endpoint denies. The contact's `userID` may survive — they are still
the parent — but they see nothing. Ending the grant is always a host-side act, whichever
surface offers the button.

### Task 8: `sneat-core-modules` — the Window's own `SpaceLinkAuthorizer`

**Id:** task-8
**Verifies:** schoolus/family-window#ac:family-asserted-link-is-not-authority
**Depends-On:** 3
**Status:** in_progress
**Size:** M

The school Space ↔ family Space edge goes through `linkage`'s `SpaceLinkFacade`
(`space_links.go:48`), giving that module its **first product consumer**. The per-subject
grant stays in the Window record; the edge says only that these two Spaces are connected.

The reuse is not free, and this task is the price. `SpaceLinkOwnerAuthorizer`
(`space_link_owner_authorizer.go:36`) requires `owner` on **both** endpoint Spaces, and a
family enrolling at a school holds `owner` on neither. So `windowus` injects its own
`SpaceLinkAuthorizer` (`space_links.go:41`) implementing the two-sided confirmation rule.

Use `ApplyTx` (`space_links.go:81`), not `Apply`, so the link and the Window commit
atomically with whatever confirmed them. Mind the interface's own contract: the authorizer
runs **after** both endpoint records are read and **before** either is mutated, which is
what lets it consume a one-use proof inside `tx` without violating read-before-write.

> **Construct a SEPARATE facade instance. Do not swap the authorizer on the shared one.**
> `SpaceLinkFacade` binds exactly one authorizer at construction and there is **no
> registry**: `linkage/api4linkage/http_apply_space_link.go:28-31` wraps a single
> `sync.OnceValue` instance around `SpaceLinkOwnerAuthorizer`, and that instance backs
> `POST /linkage/apply_space_link`. Replacing its authorizer would hand the window path's
> approval rules to **every caller of that public route** — the "widen `SpaceLinkFacade`
> globally" hazard in its most direct form. The module's own doc comment already says the
> right thing (*"Construct it in the module that owns the authorization policy; Linkage
> deliberately has no global policy registration"*). Make it a test: assert `windowus`
> owns its own facade instance and that the core route's authorizer is still
> `SpaceLinkOwnerAuthorizer`.

### Task 9: `sneat-core-modules` — the mint: a claim creates a Window, idempotently (`self`)

**Id:** task-9
**Verifies:** schoolus/family-window#ac:two-guardians-can-hold-one-student
**Depends-On:** 3, 8
**Status:** in_progress
**Size:** M

**The minting machinery, and it is relation-agnostic.** An earlier revision of this plan
folded this together with the parent-invite half and then made the whole thing depend on
Task 17, which produced a substantive deadlock the tools could not see: Task 16 must prove
the mechanism end to end, that needs a Window, **the only two things in this plan that
create one are Tasks 9 and 10**, and both sat downstream of the relation task that Task 16
itself gates. The graph stayed acyclic while the work could not start. Splitting the mint
out is the fix — see Task 33 for the parent half.

The host-initiated claim creates the Window with the claimant's uid still absent from
`spaces/{S}.userIDs` and the host's id still absent from `users/{uid}.spaceIDs`. `self`
relation only at this stage, which is all Task 16's consumer needs.

The wire role stays **`customer`**. It is already in both `OrdinaryGrantableRoles` and
`nonSpaceMemberRoles`, and the grant policy fails closed, so any other string is refused
everywhere until ratified. Products render their own label over it (Open Question 4).

**The idempotence key is the work.** `claim_personal_invite.go:444-456`'s early return is
gated on `registersSpaceOnUser` and consults `GetUserSpaceInfoByID`, which a non-member
claim never writes. The code comment there already names the replacement — the invite's own
`accepted` status plus per-write idempotence — and this task must make that true for the
Window mint as well, so a double-claimed invite yields one window and not two. The
deterministic `windowID` from Task 3 does half of it; assert the other half with a
re-claim test. That same determinism is why several holders on one subject **upsert rather
than collide**, which is this task's AC.

The projection target must be **chosen rather than derived**: refuse to create a window
with an unset `homeSpaceID` rather than silently defaulting to `GetFamilySpaceID` — which
delegates to `GetFirstSpaceBriefBySpaceType` (`userus/dbo4userus/user_dbo.go:118`, `:157`),
iterating a Go map, so it is not even deterministic across runs. Task 19 builds the surface
that asks; this task refuses to guess.

### Task 10: `sneat-core-modules` + `contactus` — Path B: the two-sided contact-link chain

**Id:** task-10
**Verifies:** schoolus/family-window#ac:family-enrols-from-their-own-space
**Depends-On:** 8, 9, 17
**Status:** planning
**Size:** M

The family-initiated path, and the founder was explicit that it *"should not involve
codes"*. Two edges, using the existing carriers and no new model:

| Family Space `F` | | School Space `S` |
|---|---|---|
| the child's family contact | ⟷ | the school's student contact |
| the enrolling adult's family contact (carries `userID`) | ⟷ | the school's parent contact |

On this path `homeSpaceID` is **derived** — the family enrolled *from* a Space, so there is
nothing to ask — while `subject` and `holder` remain the **school-side** contacts, because
the Window still governs disclosure of school data.

> **Neither side may write both halves of a link.** The initiator writes a **proposed**
> edge naming the counterpart; a link becomes effective only when a server flow with
> authority in **both** Spaces confirms it, and the Window is created only at that moment.
> A proposed edge grants nothing: no scope, no projection, no read.

Note what this task may legitimately do that a request handler may not. B′'s guard is
**provenance-scoped** — it refuses *caller-supplied* foreign refs at the request boundary
while `dbo4linkage`'s storage layer stays permissive — so this server-side flow writes the
foreign refs it owns without weakening the guard. That is why the guard could ship before
Path B existed, and it is the distinction to preserve.

### Task 11: `sneat-core-modules` — Path B's forced-approval rule

**Id:** task-11
**Verifies:** schoolus/family-window#ac:instant-policy-does-not-permit-attaching-to-an-existing-child, schoolus/family-window#ac:a-second-claim-on-one-child-always-reaches-a-human
**Depends-On:** 10, 17
**Status:** planning
**Size:** M

Separated from Task 10 on purpose. This was the **merge-blocking finding of the review's
third pass**, and it is one rule:

> **A family-initiated link may only name a school-side contact that the enrolment itself
> CREATES.** Naming a **pre-existing** school-side contact — or one that **already has a
> confirmed Window holder** — forces `approval`, **regardless of the class's
> `confirmationMode`**.

Without it, a stranger at a school running open sign-ups could name another family's child,
have the link confirm *by policy rather than by a human*, and receive that child's
timetable, prices, attendance and fees. Policy may pre-authorise admitting **new** people;
it may never pre-authorise attaching to an **existing** record.

The same rule closes the contested-claim hole from the other side: because a contact that
already has a holder always requires approval, a **second claim on one child is always a
human decision at the school**, and the existing holder's window is never disturbed by
someone else's request.

**Do not smooth the sibling friction** (Section B's last row). Every shortcut that would —
matching a supplied email, exempting a caller who already holds a Window, auto-approving a
parent-contact match — is caller-supplied or caller-influenced, and re-opens exactly this
escalation. Test the friction as a *requirement*: a second enrolment by a known parent at
an `instant` school must reach a human.

### Task 12: `sneat-core-modules` — the `restricted` lock

**Id:** task-12
**Verifies:** schoolus/family-window#ac:a-restricted-student-forces-informed-approval
**Depends-On:** 3, 11
**Status:** planning
**Size:** M

Per-subject host-side state on the document Task 3 created, carrying a **note** — the
reason it is set — plus who set it and when.

**It does not refuse anything.** A blanket block was considered and rejected: a locked
child's circumstances usually *increase* legitimate traffic — a new social worker, a
court-appointed contact, a grandparent taking over pickup — and a lock that refuses
everything either blocks those or gets switched off, which is worse than never setting it.
Instead:

1. It **overrides `instant`**, so nothing confirms by policy while it is set.
2. Every grant path — Path A's claim and Path B's link confirmation alike — consults the
   lock **ahead of any policy check**, because its purpose is to override policy. A path
   that reads the lock and merely *records* it has not implemented it.
3. Approval requires a **second, explicit confirmation** that granting does not violate the
   lock's terms, with the note in front of the approver. Two deliberate acts; abandoning
   the second leaves the request unapproved.

The lock's other half is Task 23's surface but its **state machine is here**: setting the
lock puts every existing holder into an explicit disposition — suspended, kept, or
**undecided**. No holder is auto-suspended and none survives silently; an undecided holder
is a first-class state that a later query can surface as an unresolved task. Model
`undecided` explicitly rather than as the absence of a value, or a half-finished review
becomes indistinguishable from a completed one.

### Task 13: `sneat-firebase` — declare every index before its reader ships

**Id:** task-13
**Verifies:** schoolus/family-window#ac:parent-cannot-reach-another-family
**Depends-On:** 3
**Status:** complete
**Size:** S

Add the three composite entries from Section D to `firebase/firestore.indexes.json`, in a
merge of their own, **before** Tasks 4, 7, 12 and 23 ship the code that runs the queries.
The file currently declares four composite indexes across two collection groups
(`happenings`, `qualificationStates`) and nothing for anything in this plan.

`deploy-firestore-indexes.yml` fires on push to `main` filtered to this file, so merging
this task **is** the deploy.

**A green run is not the gate, and saying it was would have contradicted this task's own
warning.** The workflow deploys, then asserts each declared index is **present** — not
`READY`. Its own comment (`:160-161`): *"A just-created index is listed while still in
CREATING state, so presence is the right assertion here."* Presence is exactly the state
that answers a query with a failure, which surfaces as a parent seeing nothing rather than
as an error anyone notices. **The real gate is that each index reads `READY`** in the
console or the Admin API. Check that before the readers merge.

Two more things this task must get right, both about not breaking what is already there:

- **Leave `fieldOverrides` alone.** The file carries **6** single-field exemptions
  (`title` on `happenings`, `teams`, `team_assets`, `team_contacts`, `team_members`,
  `users`), and the same deploy command reconciles them. Add to `indexes`; touch nothing
  else. *(Deletion is not the risk: the workflow deliberately omits `--force`
  (`:21-31`, `:130`), so it cannot remove an index missing from the file. Silently
  re-enabling a dropped override is.)*
- **Verify each declared `fieldPath` against Task 3's actual Firestore struct tags**, and
  drop any entry index merging already serves (Section D's fourth column). The file is live
  proof of why: three of its four existing composite entries are keyed on `teamIDs` /
  `teamDates`, field names the fleet has since renamed — dead indexes no query matches.

No rules change accompanies this (Section D). If a later task discovers it needs one, that
is a founder checkpoint, not an addendum here.

> **Shipped 2026-09-02** — `sneat-firebase` PR #15, merged as `d8dd14e`; the index deploy
> (run `33674364485`) succeeded and reports **7/7 declared indexes present**, all six
> `fieldOverrides` untouched. The PR also adds 13 emulator rules cases for the window model
> (57 pass, was 44), including one deliberate *success* proving a record carrying `userIDs`
> **would** be readable by its holder.
>
> **READY is still unverified, and this task's own warning is why that matters.** The
> workflow prints a state column, and it reads `UNKNOWN` for **every** declared index —
> the four pre-existing ones included — because `firebase-tools firestore:indexes` emits no
> `state` field at all. A real READY read needs the Firestore Admin API, which is behind the
> same interactive `gcloud` reauth that blocks Task 2. **Check it before any reader merges.**

### Task 14: `calendarius` — the projector, with the privacy floor as executable tests

**Id:** task-14
**Verifies:** schoolus/family-window#ac:no-other-child-in-the-projection
**Depends-On:** 4
**Status:** planning
**Size:** L

When a subject becomes a **confirmed** participant of a recurring happening in the host
Space, write a brief of it into `spaces/{F}/ext/calendarius` →
`recurringHappenings.{projectedID}`, where `projectedID` is deterministic from
`(hostSpaceID, happeningID)` so re-projection is an idempotent upsert.

Mechanics forced by the ground truth:

- **Write the whole brief every time.** A partial field-path write replaces the stored
  value and silently drops whatever it does not carry — the defect fixed in
  `backend/v0.6.17`, whose comment at `dal4calendarius/worker.go:92-95` is the warning to
  read before starting.
- **The source back-ref** is a `RelatedItem` keyed
  `calendarius/happenings/{happeningID}@{hostSpaceID}` under a dedicated `source` role —
  the existing cross-space `related` form, which gives the `calendarius` Idea's proposed
  typed back-ref its first real consumer.
- **Attribution is constructed, not copied**: the school's display name, the teacher's
  display name and the host space id travel in an `ext.<hostModule>` entry so the family
  calendar can render *"Piano — Bright Notes Music"* without a cross-space read it is not
  authorised to make.
- **The projector is a privileged cross-space writer** — it writes into a Space the acting
  user is not a member of. Keep it a single narrow audited capability, never a general
  "server may write anywhere" seam.

**The privacy floor is an allow-list of NAMED FIELDS, failing closed** — never a redaction
pass over a copied object, which would leak every field added upstream later, and never a
struct-level allow-list, which is a redaction pass wearing an allow-list's clothes.

**Projected:** `Title`, `Type`, `Kind`, `Status`, `Levels`, slot timing, slot `locations`.
**Not projected:** `Summary`, `Ext` wholesale, the whole `Cancellation` struct, `Prices`,
slot `pricing`, and — the line that matters most — **`related` at both the happening level
and every slot level**.

Two departures from what the design's §6 table allows, both narrowing:

- **`Prices` and slot `pricing` are out of v1.** They are bridge **3**'s (family budget)
  raw material, and Section B excludes bridge 3. Bridge 1 is *calendar identity*; it does
  not need money to cross. Projecting a school's fee for a child into a Space that Task 19
  correctly warns *"everyone in it sees … including an ex-partner or a lodger"* is a
  disclosure that should arrive **with** the budget bridge and its own consent framing, not
  ahead of it. Add them there.
- **`Cancellation.at` is out too, and the design's own allow-list could not have carried
  it.** `Cancellation.Validate()` requires `By.UID` (`dbo4calendarius/happening_slot.go:17-23`)
  while the floor denies `by` as a staff UID — so a projected `Cancellation` with `at` and
  no `by` fails validation. And `HappeningBase` (`happening_base.go:14-29`) has **no other
  timestamp field** to put it in. So: leave `Cancellation` **nil** (it is `*Cancellation`
  with `omitempty`, so nil is legal), carry the cancelled *state* in `Status`, and put the
  cancellation timestamp in the **constructed `ext.<hostModule>` entry** this task already
  writes for attribution. That entry is built from named values and is the only carrier
  available.

> **A malformed brief poisons the whole family calendar.** `CalendariusSpaceDbo.Validate()`
> iterates and validates **every** brief in the map, so one invalid projected entry
> invalidates the entire family Space's calendarius document — not just the projection.
> This is why the `Cancellation` question above is a correctness issue and not a
> presentation one.

Three tests are the deliverable as much as the code is:

1. **A test that copies the source `related` map must FAIL.** In the host Space that map
   holds every participant of the class; copying the brief wholesale publishes the class
   roll into a family's Space. The projector builds a **fresh** `related` with exactly two
   entries: the source back-ref and the subject's own contact.
2. **The same, at slot level.** `HappeningSlot` embeds `WithRelated` too
   (`slot.go:13-18`); stripping only the happening-level map leaves the roster in the
   slots. Both levels, or neither is safe.
3. **A field added to `HappeningBase` upstream does not appear in a projection** until it
   is named. That is the difference between an allow-list and a promise.

`Cancellation` cannot be the source struct with fields blanked, because its `Validate()`
requires `By.UID` — carry the cancelled *state* via `Status` plus the timestamp and
construct the family-facing shape. This is the concrete reason the floor names fields.

Recurring happenings only. A single happening has nowhere to land (Section B).

### Task 15: `calendarius` — lifecycle propagation

**Id:** task-15
**Verifies:** schoolus/family-window#ac:cancellation-reaches-the-family
**Depends-On:** 14
**Status:** planning
**Size:** L

Every one of these is a way the family calendar starts lying, which is worse than it being
empty:

| Event | Required behaviour |
|---|---|
| happening edited in `S` | re-project the whole brief under the same `projectedID` |
| occurrence moved or cancelled | must project — calendarius models these as per-date adjustments (`adjustments.go:11-13`, `:32-35` on `CalendarDayDbo`), not materialised instances, so an unprojected cancellation shows a lesson that is not happening |
| happening cancelled or archived | project the cancellation; **do not silently delete** — a vanished lesson reads as a bug |
| participant removed / unenrolled | **delete** the projection. Orphan briefs are the default failure mode of every fan-out design |
| **happening deleted in `S`** | **delete every projection of it, in every home Space.** This row was missing from an earlier revision, and its absence is the orphan-projection path the row above names as the default failure mode: a recurring happening hard-deleted in the school leaves its brief in every family Space **forever**, and Task 7's erasure traversal will never find it — that traversal is keyed on the **window**, not on the projection, so a copy whose source no longer exists is invisible to it |
| window revoked or suppressed | delete this window's projections; `suppressed` is read from the mirror before every write |

> **Do not hook only the full-overwrite sites, and do not forget the DELETE sites.**
> Section A's census row is the trap, twice over.
>
> *Occurrence moved or cancelled* and *slot changed* are the **partial** field-path paths —
> `happening_cancel.go:109-113`, `happening_cancel_revoke.go:73-79`,
> `slot_delete.go:116-119,125-128`, `happening_slot_update.go:108-111`,
> `happening_contact_add.go:153-160`, `happening_contact_remove.go:107-115`. A projector
> hooked at `dal4calendarius/worker.go:90-99` alone propagates creates and edits and
> silently misses every cancellation.
>
> *Happening deleted* is the **whole-entry delete** pair, which no earlier revision of this
> plan named at all:
>
> | Site | Code |
> |---|---|
> | `facade4calendarius/happening_delete.go:33-34` | `update.ByFieldPath([]string{RecurringHappeningsField, request.HappeningID}, update.DeleteField)` |
> | `delays4calendarius/happening_delays.go:54` | `update.DeleteByFieldPath(RecurringHappeningsField, happeningID)` |
>
> And two whole-brief **writes** the earlier revision also missed:
> `facade4calendarius/event_happenings.go:508-510` (`syncRecurringEventBrief`, the entire
> eventus path) and `update_happening_texts.go:61` (lazy-creates an absent brief).

Enumerate the hook points from the code rather than from this list, and add a test that
fails when a new brief-write **or brief-delete** site appears unhooked — 16 statements
across 12 files is already two files more than the design records, and it will grow again.
The test must cover both directions: a projector that propagates every write and no delete
produces exactly the orphans this task exists to prevent.

### Task 16: `communitycentrum` — prove the mechanism on a `self` consumer

**Id:** task-16
**Verifies:** schoolus/family-window#ac:enrolment-appears-on-the-family-calendar
**Depends-On:** 6, 9, 15
**Status:** blocked
**Size:** M

One `self`-relation consumer, end to end, before the mechanism is pointed at a minor's
data. **The `Depends-On` line is what makes "end to end" true rather than aspirational**:
Task 6 puts the mirror upstream so this consumer can exercise it, and Task 9 puts the
**mint** upstream — without it this task would have to prove a mechanism using a Window
that nothing in the plan can create. An earlier revision depended on Task 15 alone, whose
ancestor set contains neither. A community centre projecting "Tuesday pottery" — a **recurring activity** —
exercises the record, the port, the index, the mirror, the projector, the privacy floor and
the lifecycle at the smallest blast radius there is: holder and subject are one contact, no
relation edge to resolve, no child involved.

`gametable` is the equally valid alternative. A room or venue **booking** is not: it is
`HappeningKindBooking`, single by definition, and cannot project at all.

> **Marked `blocked`, because it is — and because it gates nine tasks.** Task 16 sits
> upstream of 17, 18, 22, 24, 25, 26, 27, 29, 30 and 32: every product surface except 19,
> 20, 21, 23 and 28. An earlier revision left it `planning` while stating the risk only in
> prose, which put the plan's largest single scheduling dependency on the board as if it
> were ready to start.
>
> **What blocks it:** `communitycentrum` has no window feature, no `self`-consumer task in
> either of its plans (`notices-v1`, `venue-booking-journey`), and its only Feature carrying
> recurring happenings — `room-bound-happenings` — is still `Status: Draft`. Nothing in that
> repo references the Window model at all (grepped).
>
> **What unblocks it:** a `communitycentrum` (or `gametable`) owner accepting the
> `self`-consumer task, *or* a founder decision to proceed straight to Task 17 and prove the
> mechanism on a school instead — which means a minor's data at the largest blast radius.
> That is Open Question 3, and it is a founder call, not something this plan decides by
> omission.

### Task 17: `sneat-core-modules` — the `parent` / `guardian` relation, and subject consent

**Id:** task-17
**Verifies:** schoolus/family-window#ac:a-student-taking-control-sees-and-can-revoke-holders
**Depends-On:** 16
**Status:** planning
**Size:** M

Extend `relation` beyond `self`, resolving the holder→subject edge from contactus'
`RelatedAsParent` / `RelatedAsChild` (`get_related_contacts.go:15-16`) **inside the host
Space**, which is where every edge the port reads already lives.

And the OQ2 ratification, which is a state machine rather than a screen: **there is no
birthday cliff**. Nothing happens when a date passes — deliberately, because date-of-birth
coverage is poor and a rule keyed on it would fire for some students and silently not for
others. Control transfers when the **subject claims their own account**: from that moment
they may revoke any existing holder, and **every new grant over them additionally requires
their consent**. Consent is additive — it joins host approval rather than replacing it — so
the invariant and host-side ownership are untouched. Where a `restricted` lock is also set,
both apply and neither overrides the other.

Read `sneat-club`'s `backend/const4sneatclub/module.go` (amended by `964dbb5`) before
starting. Its dual-role caveat is the one thing this plan says a schoolus build will get
wrong: a parent who also coaches (or teaches) **is** a member, gate G1 gives them the whole
subtree, and their Window constrains nothing.

**Make it a test, not a "read this first".** Given the plan singles it out as the likely
error, a note in a task body is the weakest possible enforcement. Assert that a holder who
is *also* in `spaces/{S}.userIDs` is reported by the authority port as a member — with the
Window orthogonal to, and not narrowing, that membership — so no surface can be written on
the assumption that holding a Window implies constrained access.

### Task 18: `schoolus` — the parent's own surface, read from the mirror

**Id:** task-18
**Verifies:** schoolus/family-window#ac:parent-cannot-reach-another-family
**Depends-On:** 6, 17
**Status:** planning
**Size:** M

A parent-facing route listing the children they hold a window for, rendered from the
**home-Space mirror** by an ordinary client Firestore read — the holder is a member of
their own family Space, so this needs no endpoint, no rules change and no new authority.

That is worth stating because it narrows the platform read-convention exception more than
the Feature implies: only the **detail** reads (Task 24) leave the convention. The parent's
index surface stays on it.

The surface must not disclose the existence of any other student — through search, counts,
empty states, or the difference between "not found" and "not permitted".

> **Auto-deploy, so the stub is what users see.** `.github/workflows/deploy-landings.yml`
> fires on `push` to `main` filtered to `landings/**`, `apps/**`, `libs/**` and ships to
> Cloudflare. Until Task 27's hop 4 lands, this surface renders
> `NotBuiltYetPageComponent` with honest copy — no fixtures, no seeded parent, no demo
> child. **Task 32 removes it**; this task must not.

The component is
`libs/extensions/schoolus/ui/src/lib/pages/not-built-yet/not-built-yet-page.component.ts:91`,
already routed for `schedule`.

### Task 19: `schoolus` — the projection-target chooser, in the school's own branding

**Id:** task-19
**Verifies:** schoolus/family-window#ac:target-is-chosen-in-the-school-branded-surface
**Depends-On:** 9, 17
**Status:** planning
**Size:** M

On Path A the parent must **choose** which of their own Spaces the child's schedule is
projected into, and the choice happens **inside School Portal's own school-branded surface
at claim time** — not in sneat.app. This is settled for all four consuming products by the
platform document's §9: it is the parent's first contact, the onboarding doctrine forbids
leading with the unfamiliar brand, and it is the best onboarding moment in the whole funnel.

A new step in the existing frame: the unguarded `join/:spaceType` landing
(`app.routes.ts:32-37`) and the register wizard (`:46-91`, sneat-specs decision 0006) are
both already built and already unguarded, so this is a step, not a shell.

Requirements that are easy to skip and are the point:

- **Both** the family and the personal Space are offered. Every user has both, so a target
  always exists — but it MUST NOT be picked silently. Do not default to
  `GetFamilySpaceID`: it delegates to `GetFirstSpaceBriefBySpaceType`
  (`userus/dbo4userus/user_dbo.go:118`, `:157`), which **iterates a Go map**, so "the first
  family Space" is not merely wrong for a separated parent or a grandparent — it is not
  even *deterministic across runs*. A silent default here would send the same parent's
  child to different Spaces on different days.
- **The members of the target Space are shown before the choice is confirmed.** A
  projection lands in a Space, not an inbox: everyone in it sees the child's schedule and
  the school's prices, including an ex-partner or a lodger. Disclose that in plain language
  at consent time, not in a tooltip.
- **No projection is written until a choice is made.**
- On Path B there is nothing to ask — the family enrolled *from* a Space and the link names
  it. Do not build a chooser there.

> **Auto-deploy, so the stub is what users see.** `.github/workflows/deploy-landings.yml`
> fires on `push` to `main` filtered to `landings/**`, `apps/**`, `libs/**` and ships to
> Cloudflare. Until Task 27's hop 4 lands, this surface renders
> `NotBuiltYetPageComponent` with honest copy — no fixtures, no seeded parent, no demo
> child. **Task 32 removes it**; this task must not.


### Task 20: `calendarius` — only *confirmed* participation projects

**Id:** task-20
**Verifies:** schoolus/family-window#ac:pending-enrolment-does-not-project
**Depends-On:** 14
**Status:** planning
**Size:** S

**The repo is `calendarius`, not `schoolus`** — an earlier revision put it in the wrong
one. The behaviour is a branch in the projector (Task 14), which is calendarius code;
schoolus has no say in it and, as Section A records, **no Go dependency on calendarius at
all**.

The whole of the enrolment handshake, and no more of it: **the projector keys on confirmed
participation only.** A pending enrolment — awaiting approval under the school's policy —
projects nothing; when a human approves it, it appears. Projecting a pending enrolment
would put a class on a family's calendar that their child did not get into.

**Name the signal before writing the branch — there is no shipped one.**
`WithConfirmationMode` is *"stored and read by nothing"* (`grep 'ConfirmationMode =='` →
zero hits, repo-wide and fleet-wide), and it is a **mode**, not a per-participant state:
even enforced, it would say how a happening admits people, not whether *this* participant
is confirmed. So this task's first deliverable is the mechanism — a per-participant
confirmed/pending state on the happening's participation edge — and it is a change to the
Reservation model's territory, not something to invent locally. Raise it there — as a
change to `RESERVATION-MODEL.md`, the way `room-hire-and-enrolment-policy#REQ:mechanism-is-platform`
requires — rather than adding a fifth confirmation concept to a fleet that already has
four. This is Open Question 2.

Until that signal exists the projector must **fail closed**: no participation state means
no projection, never an optimistic one. That is testable today and is this task's floor.

Everything else about policy — eligibility constraints, where date of birth comes from, how
a refusal is worded — belongs to the Reservation model and is
[room-hire-and-enrolment-policy](../features/schoolus/room-hire-and-enrolment-policy/README.md)'s,
not this plan's.

### Task 21: `schoolus` — enrol from your own family Space

**Id:** task-21
**Verifies:** schoolus/family-window#ac:family-asserted-link-is-not-authority
**Depends-On:** 11, 19, 31
**Status:** blocked
**Size:** M

Path B's surface: a family already on Sneat enrols their child at the school without
waiting for an invite, choosing an existing family contact or creating one.

The contact picker reads the family's **own** Space by client Firestore — they are members
of it, so this is an ordinary read — and submits a link **proposal** through authenticated
HTTP. It never writes into the school's Space, and it must never present a school-side
contact for the family to pick: the family names a person, and the school's contact is
created by the enrolment (Task 11's rule) or the request goes to a human.

Honest states are the substance here, not the polish:

- while a proposal is pending, the surface says **pending** and shows nothing of the
  school's data;
- a request that falls back to approval says **so, and why**, in words a parent
  understands — including the sibling case, which is the one that will be reported as a bug;
- a refusal never distinguishes "no such student" from "not your student".

> **Auto-deploy, so the stub is what users see.** `.github/workflows/deploy-landings.yml`
> fires on `push` to `main` filtered to `landings/**`, `apps/**`, `libs/**` and ships to
> Cloudflare. Until Task 27's hop 4 lands, this surface renders
> `NotBuiltYetPageComponent` with honest copy — no fixtures, no seeded parent, no demo
> child. **Task 32 removes it**; this task must not.


### Task 22: `schoolus` — the two revocations, as two controls

**Id:** task-22
**Verifies:** schoolus/family-window#ac:a-non-holder-cannot-revoke
**Depends-On:** 6, 7, 18
**Status:** planning
**Size:** M

Stopping the calendar feed and ending the grant are **different operations** and MUST NOT
be offered as one control:

- **Stop the projection** — sets `suppressed` on the mirror and deletes that window's
  projected lessons. Attendance and the rest still resolve. It is home-Space-local: no
  write reaches the school, and the school is not required to act.
- **End the grant** — revokes the Window: all projections deleted and every scope emptied,
  so every endpoint denies. Always a host-side operation, whichever surface offers the
  button.

Only the window's **holder** — one specific contact — and the school's staff may perform
either. Another adult in the same family Space is refused both, and the child's lessons
stay on the calendar. That is this task's AC, and it is a test, not a disabled button:
the refusal must hold at the server.

> **Auto-deploy, so the stub is what users see.** `.github/workflows/deploy-landings.yml`
> fires on `push` to `main` filtered to `landings/**`, `apps/**`, `libs/**` and ships to
> Cloudflare. Until Task 27's hop 4 lands, this surface renders
> `NotBuiltYetPageComponent` with honest copy — no fixtures, no seeded parent, no demo
> child. **Task 32 removes it**; this task must not.


### Task 23: `schoolus` — the staff side: grant, revoke, the lock and its per-holder review

**Id:** task-23
**Verifies:** schoolus/family-window#ac:locking-a-student-forces-a-decision-on-each-holder
**Depends-On:** 12, 13
**Status:** planning
**Size:** L

Staff surfaces over Task 12's state machine: who can see this child, granting and revoking,
the pending queue, and the lock.

The lock flow is the hard part and its shape is ratified rather than open. Setting
`restricted` presents **every existing holder** and requires an **explicit per-person
decision** — suspend this one, keep that one — each recorded with who decided and when.
Auto-suspending everyone was rejected because an unverified allegation would cut off a
legitimate parent; leaving existing access alone was rejected because staff would believe
the child protected while the person of concern kept what they had. **No default in either
direction.** If staff abandon the flow part-way, the undecided holders surface as an
unresolved safeguarding task, never as a silent keep.

Approving any new request for a locked subject shows the **note** prominently and requires
a **second explicit confirmation**. Abandoning the second step leaves the request
unapproved.

One thing this surface must **not** imply: that the lock is comprehensive. A parent can
share their child's calendar — including lessons already projected into their own family
Space — from their own Space, with no school involvement, and the lock cannot reach it. A
school enforcing a court order has restricted **its own** disclosures. Say that where staff
set the lock; do not let the UI make a promise the platform cannot keep.

> **Auto-deploy, so the stub is what users see.** `.github/workflows/deploy-landings.yml`
> fires on `push` to `main` filtered to `landings/**`, `apps/**`, `libs/**` and ships to
> Cloudflare. Until Task 27's hop 4 lands, this surface renders
> `NotBuiltYetPageComponent` with honest copy — no fixtures, no seeded parent, no demo
> child. **Task 32 removes it**; this task must not.


### Task 24: `schoolus` — the one scoped read endpoint that has a store behind it

**Id:** task-24
**Verifies:** schoolus/family-window#ac:detail-reads-go-through-the-server
**Depends-On:** 4, 17
**Status:** planning
**Size:** M

`GET /v0/schoolus/student_attendance`, added to
`backend/api4schoolus/routes.go`'s `RegisterHttpRoutes` — following the in-fleet GET
precedent at `invitus/api4invitus/routes.go:8-9` rather than inventing a read-shaped POST.

**Its justification, cited rather than assumed** — and it is *not* the strong one. Platform
§4b splits the exception in two, and this endpoint sits on the weaker half: *"Attendance,
grades, fees, documents: a cost and revocability trade, not impossibility."* Per-document
`userIDs` grants (gate G3, which `isGrantedToUser()` at `firestore.rules:3-8` already
honours) **would** work here. Server endpoints are chosen anyway, because a uid fan-out
across every readable record leaves no single list to revoke from, and revocation and
erasure are exactly what the Window exists to make answerable. **This must not be written
up as an impossibility** — the impossibility argument belongs to the calendar alone, where
the target is a shared space-module document that cannot carry per-user grants, and that is
why the calendar is a projection and not an endpoint at all.

Properties, each a test: scope derived server-side from the caller's windows; the
client-supplied student id treated as a **filter** intersected with that scope, never an
authority; `403` for anything outside it, **byte-identical** to the answer for a student id
that does not exist; snapshots, never a live stream.

**Attendance only.** `assessment` follows the same shape when a surface writes grades;
`billing` and `documents` have **no store anywhere in the composed slice**, so their
endpoints are not written and their scopes deny. The parent-facing surfaces for them say so
(Section B). Writing them would be mocking a backend, which this plan does not do.

Adding this route needs **no new wiring in `sneat-go`**: `pkg/modules/schoolus/module.go:18`
already calls `RegisterHttpRoutes` wholesale. It needs a `schoolus/backend` tag and the pin
bump in Task 27.

### Task 25: `contactus` + `schoolus` — the teacher card, copied and tiered

**Id:** task-25
**Verifies:** schoolus/family-window#ac:teacher-card-carries-professional-fields-only
**Depends-On:** 10, 17
**Status:** planning
**Size:** L

The one place this design deliberately **forks** person data, against the platform's
"reference, never fork" discipline, justified by what a family actually needs: the teacher
in their own address book, searchable, usable from the phone, and still there after the
child leaves. Nothing else in this plan forks a record and nothing else should.

Nothing copies a contact between Spaces today (Section A) — this is genuinely new code over
existing carriers (`WithMultiSpaceContacts`, `SetContactBrief`, `AddContact`).

**The allow-list is the platform's §4c and is not restated here.** The Feature's own text
justifies that with a "six versus eleven" comparison; **the arithmetic does not hold** —
§4c's *Never copied* column is **8 rows naming 18 fields** (`DoB`; `Gender`; personal
mobile / personal email / `Address` / `VATNumber`; `WithUserID` / `AccountsOfUser`;
`RolesField`; `WithOptionalRelatedAs`; `WithGroupIDs` / `Joined` / `InvitesCount` /
`ParentID`; `AgeGroup` / `PetKind` / `Status` / `WithUpdatedAndVersion`). The **conclusion**
survives the correction and is why this task body restates nothing: a short list in a
consumer document reads as permission for everything it omits. Implement against §4c. **One rule is repeated because a reviewer must be able to check
it without leaving this document: the teacher's `userID` and `AccountsOfUser` never cross,
under any circumstances.** A copy is a card, not a handle on a person's account.

**The school controls the content per teacher, not the teacher.** Ship the **direct** and
**front-office** tiers, configured per teacher by the school. **Do not ship
`identity-only`** — a family holding a name-and-role-only card has exactly one route to that
teacher, through portal messaging, which does not exist anywhere in the slice School Portal
composes. The tier is a requirement on that future work, not on this task, and shipping it
would hand a family a dead end. Equally: offer no teacher-facing suppression switch. Card
suppression was rejected because the families of that one teacher would get a visibly worse
experience for a reason they cannot see; mandatory direct contact was rejected because it
forces exposure. The preference is settled between the teacher and the school — an
employment matter — and recorded as this configuration.

Keep the copy list durable and queryable **host-side**. It is the only record of where the
copies went, and a teacher's erasure request has to reach every family that ever held one —
a third party who never chose any of those Spaces. Do not reach for a cross-space collection
group query instead: the host-side list is what §4c argues for, and it avoids a privileged
read across every tenant's contacts.

**Four things are undefined and an implementer cannot start without them.** They are named
here rather than left to be discovered, because nothing is inherited — `CopyContact` greps
to zero across `contactus`, `sneat-ext-contracts` and `sneat-core-modules`:

1. **The copy's id in `F`.** Deterministic from `(teacherContactID, hostSpaceID)` keeps the
   copy idempotent across re-syncs; a generated id needs the host-side list to be the only
   way back. Pick one and say why.
2. **Collision with a contact the family already holds** for that person — the piano
   teacher who is also a neighbour. Merge, skip, or create a second card? Silently merging
   would let school-controlled fields overwrite the family's own record.
3. **What "frozen" means concretely** (Task 26 depends on this answer): a flag on the copy,
   a cleared `source` link, or a detached record. A cleared link loses the erasure trail; a
   flag keeps it and must then be honoured by every sync path.
4. **What triggers the copy** — the window grant, the enrolment, or per teacher of each
   class the child attends. The third is what `#ac:teacher-card-carries-professional-fields-only`
   implies (*"a teacher who also teaches two other classes"*), and it is the most work.

This task is **L**, not M: it is three deliverables — the cross-space copy mechanism, the
school's per-teacher tier configuration surface, and the durable host-side copy list.

### Task 26: `contactus` — the teacher card's sync, and the two triggers that stop it

**Id:** task-26
**Verifies:** schoolus/family-window#ac:teacher-card-syncs-while-enrolled, schoolus/family-window#ac:teacher-card-freezes-on-either-trigger
**Depends-On:** 25
**Status:** planning
**Size:** M

Separated from Task 25 because a copy and a **live cross-space write path** are different
work with different failure modes, and because this half adds a second member to
security-floor item 8's closed set of privileged cross-space writers — the projector was the
only one until the OQ10 ratification made that untrue.

The card tracks its source for exactly as long as **both** hold: the child is still enrolled
with that teacher, **and** the teacher is still employed by the school. Frozen-at-copy was
rejected because families end up calling dead numbers on a card that looks current;
synced-forever because ex-students' families would track a teacher indefinitely.

Two consequences that must be built rather than assumed:

1. **The allow-list applies on every sync, not only at first copy.** Otherwise a field added
   to the contact model upstream later silently starts flowing into family Spaces that were
   never assessed for it. Share one code path with Task 25's copy so the two cannot drift.
2. **Two independent termination triggers, either sufficient** — the child stops being
   taught by that teacher, **or the teacher leaves the school**. The second is the one a
   build forgets, because *nothing about that child's enrolment changes when it fires*. Test
   it directly: a family whose child is still enrolled must stop receiving updates the
   moment the teacher leaves.

When either ends, syncing stops and the card **remains**, frozen, as an ordinary family
contact the family may keep or delete. Revocation and unenrolment stop the sync too, and
leave the copy in place for the same reason.

### Task 27: The four-hop release wave, ending in a `sneat-go` pin bump

**Id:** task-27
**Verifies:** schoolus/family-window#ac:enrolment-appears-on-the-family-calendar
**Depends-On:** 7, 15, 24, 26
**Status:** blocked
**Size:** M

**This is not "the pin bump", and an earlier revision of this plan called it that.** Naming
every task's repo while hiding the *version*-level chain inside a task body is the Summary's
own warned-against failure, one layer down. Reaching a deployed `sneat-go` takes **four
hops**, provider-first, each one *bump the provider pin, then cut a tag*, with nothing
downstream compiling until the hop before it lands. Section F is the map; this task walks it.

**This table lost its first row on 2026-09-02, when Task 5 was superseded.** The
`sneat-ext-contracts` hop existed only to carry that task's `ContactBrief` field; nothing
else in this plan needs a contracts change. An operator following the old table would cut a
`contactus/vX` tag for a field that was never added, so the row is removed rather than left
with a note.

| # | Repo | Carries | Tag to cut | Manual? |
|---|---|---|---|---|
| 1 | `sneat-core-modules` | Tasks 3–12, 17 — no upstream bump; this is the first hop | `vX` (latest `v0.69.4`) | **yes** |
| 2a | `calendarius/backend` | Tasks 14–15 — bump to hop 1 first | `backend/vX` (latest `backend/v0.8.2`) | **yes** |
| 2b | `contactus/backend` | Tasks 10, 25, 26 — bump to hop 1 first | `backend/vX` (latest `backend/v0.3.0`) | **yes** |
| 3 | `schoolus/backend` | Task 24 — bump to hop 1 first (it pins `v0.68.1` today, `backend/go.mod:10`, and has **no** Go dependency on contactus or calendarius) | `backend/vX` | **no — automatic** |
| 4 | `sneat-go` | all of the above, moved together | — | **yes, and user-gated** |

Hops 2a and 2b are independent of each other and may run in parallel. Hop 3's tag is **not**
a manual step: `schoolus/.github/workflows/backend-ci.yml:64-73` delegates to `strongo/cicd`
with `tag_prefix: backend/v`, so merging to `main` cuts it — do not hand-tag it. Record the
tag each hop actually emits in this task's body as it lands, so hop 4's `go.mod` edit is a
transcription rather than a search.

**Delivery step 1 is already deployed and this is the *second* batch, not the first.**
`sneat-go` PR #1038 merged at 2026-09-02T15:15:06Z (`dd6af4b5`) and Cloud Run deployed it at
15:34:12Z, so production already pins `sneat-core-modules v0.69.4` (`go.mod:103`),
`contactus/backend v0.3.0` (`:84`) and `calendarius/backend v0.8.2` (`:78`), with
`schoolus/backend v0.1.3` (`:100`) untouched. That batch carried **no window code**, because
none existed.

Hop 4 needs no route wiring — `sneat-go`'s `pkg/modules/schoolus/module.go:18` already calls
schoolus's `RegisterHttpRoutes` wholesale — so it is a `go.mod` change and nothing else. It
is **user-gated** exactly as #1038 was; do not merge it as a consequence of finishing Task 26.

Until hop 4 lands *and Cloud Run reports success*, every surface in Tasks 18–23 stays on its
honest-unavailable state. **Task 32 is what turns that off**, and nothing else in this plan
does.

### Task 28: `schoolus` — funnel instrumentation for bridge 1

**Id:** task-28
**Verifies:** schoolus/family-window#ac:target-is-chosen-in-the-school-branded-surface
**Depends-On:** 19, 21
**Status:** planning
**Size:** S

Emit `funnel_bridge_offered` and `funnel_bridge_taken` at the points and with the parameters
Section E defines, through the existing `AnalyticsService` token
(`sneat-libs/libs/core/src/lib/analytics.interface.ts:32-34`, over `IAnalyticsService` at
`:14-30`) — no new transport, no second taxonomy.

The doctrine's bar is that **every bridge is instrumented from the day it ships**, and this
is bridge 1 of nine. The names put the stage in the event and the channel in a parameter
precisely so bridges 2 through 9 can reuse them; a per-bridge event name would give the
fleet nine dashboards and no comparison.

`retained` is measured in sneat.app and is not this repo's to emit. Do not claim the bridge
is measured — Open Question 7 carries the gap.

### Task 29: `schoolus` — routes, unit tests and the production route walk

**Id:** task-29
**Verifies:** schoolus/family-window#ac:enrolment-appears-on-the-family-calendar
**Depends-On:** 18, 19, 21, 22, 23
**Status:** planning
**Size:** M

Three gates, none of which the others substitute for:

1. **Angular unit tests** for every new component and service — vitest through
   `@angular/build:unit-test`, run by `frontend-ci.yml`'s `lint test build`. Assert the
   refusals, not only the happy paths: a non-holder cannot suppress, an unknown scope
   renders nothing, an honest-unavailable state is shown rather than an empty list.
2. **Every new route added to `prod-smoke.spec.ts`'s `ROUTES`** (`:38-67`). That array is
   hand-copied from the real route tables and says so, so it drifts silently — the walk is
   the only gate that catches the duplicated-`@sneat/ui` NG0201 class of failure, which
   lives only in the built artifact. Be precise about what it proves: the walk is
   **anonymous**, so for a guarded route it proves the route resolves and redirects to
   `/login` without an `NG0xxx`, not that the surface works.
3. **Go tests on a real dalgo in-memory DB** — `sneatcoretesting.NewMemoryDB()`, whose
   strict Firestore profile fails a transaction that reads after its first write, so
   **hoist reads above writes**. No gomock stand-in for the DB in any facade test that
   crosses a transaction boundary.

### Task 30: `schoolus` — keep the spec tree and this board true

**Id:** task-30
**Verifies:** schoolus/family-window#ac:detail-reads-go-through-the-server
**Depends-On:** 24, 27
**Status:** planning
**Size:** S

Spec truth, and it is real work rather than bookkeeping:

- **Amend `schoolus#REQ:read-path`.** It already foresees this carve-out and says the
  access-model design *"MUST amend this REQ explicitly rather than quietly working around
  it"*. The amendment is narrower than that REQ anticipates: staff surfaces keep direct
  Firestore reads; the **parent's index surface also stays on client reads**, because the
  mirror lives in a Space the holder is a member of; only the **detail** reads move to
  scoped endpoints, and the reason differs by class (Task 24). Move the Feature
  Approved → Amending → Approved through `specscore feature change-status`, never by editing
  a Status line.
- **Reconcile this plan's task statuses** with what actually shipped, through
  `specscore plan reconcile` / `change-status` — not by hand-editing `**Status:**` lines,
  which is how `music-language-school-v1` ended up needing two corrective passes.
- **Update the funnel map row** for `FC-school-portal-calendarius-01` from *planned* to
  built, in `backstage`, with the instrumentation Task 28 actually emitted and the
  `retained` gap stated rather than glossed.
- **Put the event-name convention where the other eight bridges will find it.** Section E
  names three fleet-wide events, and recording them only in a `schoolus` plan guarantees
  bridge 2 invents its own. Add them to
  `backstage/docs/standards/funnel-channels-format.md`, which today defines the record
  format and the `offered → taken → retained` discipline but **no event-name strings**.
- **Record the `REQ:teacher-scope` waiver in the repo that owns the REQ.** Section B's
  waiver is correct in substance but filed in the wrong place: it is **not** a schoolus REQ
  — it is `school-portal/roles-permissions#REQ:teacher-scope`, defined in **backstage** at
  `spec/features/school-portal/roles-permissions/README.md:63` and only *referenced* from
  here (`spec/README.md:46`, `spec/decisions/0001-…`). A waiver recorded only in a
  consumer's plan is a waiver the owning Feature never learns about.
- **Confirm Task 31's room-hire edit actually landed**, and nothing since has reintroduced
  the stale claim. That edit is **Task 31's**, not this task's, and there is nothing to
  adjudicate: OQ6 is ratified, `REQ:family-initiated-enrollment` is current. An earlier
  revision listed it here as an open cross-reference to "resolve … whichever way it goes",
  which duplicated Task 31 and reintroduced exactly the equivocation the fix removed.

### Task 31: `schoolus` — correct the room-hire Feature's stale caller→subject claim

**Id:** task-31
**Verifies:** schoolus/family-window#ac:family-enrols-from-their-own-space
**Depends-On:** —
**Status:** complete
**Size:** S

**Done by the PR that carries backstage FD9/FD13 into the consumer docs
(2026-09-02).** Both edits below are made, and the ratifications that arrived
with them made the correction larger than this task anticipated: the caller→subject
link is not merely "answered for the window path" — **FD9 and FD13 specify the
enrolment entry itself** (pick from your own family space, or add someone new;
the platform mints a linked school-side contact; the reservation names the
school-side record), and a booking **never attaches** to a pupil the school
already holds. The Feature now says so.

A small spec edit that had to land **before Task 21**, because Task 21 builds the
surface the stale text says cannot exist.

An earlier revision of this plan filed this as an open question and said it "blocks Task 21
squarely" — while leaving Task 21 `planning` with no edge to anything that resolves it, and
scheduling the resolution in the final task. Worse, it treated a **ratified** founder
decision as open. Platform OQ6 was ratified on 2026-09-02 and is recorded verbatim in the
design this plan implements (`WINDOW-MODEL.md:577-581`, the founder's *"both scenarios. But
2nd should not involve codes…"*, and `:587-591`, *"**Path B — family-initiated** (ratified
now)"*), and again in `RESERVATION-MODEL.md`. So
`family-window#REQ:family-initiated-enrollment` **is current** and the room-hire text is the
stale one. There is no question to answer — only an edit to make.

In `spec/features/schoolus/room-hire-and-enrolment-policy/README.md`:

- **Not Doing (`:251-258`)** — re-scope the bullet. *"the caller→subject link is still open,
  because `guardian` is not a contactus role. Until it is answered, enrolments here are
  entered by staff. That is now true for **every** consumer"* becomes: the caller→subject
  link **is** answered for the window path by `family-window#REQ:family-initiated-enrollment`
  and `WINDOW-MODEL.md` §3b (OQ6, ratified 2026-09-02 — both directions, contact linking not
  codes); **room hire** enrolments stay staff-entered because a hall hirer has no subject
  relation to establish.
- **Architecture & Dependencies (`:238`)** — soften *"Not the Window model, and deliberately
  not dependent on it"* to: independent **for room hire**; the family-enrolment path depends
  on the Window model's Path B, and Path B's confirmation rides this model's
  `confirmationMode`. *(Note for accuracy: this passage is in Architecture, not Not Doing —
  an earlier revision of this plan attributed it to the latter.)*

Move the Feature through `specscore feature change-status` if its status requires it; never
hand-edit a Status line.

**What the FD9/FD13 ratifications add to the tasks around this one**, recorded here so the
next implementer does not have to re-derive it from the platform document:

- **Task 33 is where the picker lives.** Path A's parent half and the booking's
  pick-or-create step are the *same surface* reached from two directions — an invite, or a
  booking. Building two would give a family two ways to name their own child.
- **Task 8's authorizer and Task 9's idempotent mint are now load-bearing for enrolment,
  not only for claims.** Re-enrolment, a second child, or a second class must **reuse** the
  existing link rather than mint a second school-side contact.
- **Task 17's `parent`/`guardian` relation is what the picker's "my child" case resolves
  to.** Until it lands, the picker can only serve the self-enrolment case honestly.

### Task 32: `schoolus` — turn the honest-unavailable state off, and prove the anchor

**Id:** task-32
**Verifies:** schoolus/family-window#ac:enrolment-appears-on-the-family-calendar
**Depends-On:** 27
**Status:** planning
**Size:** M

**Nothing else in this plan ever removes the stub.** An earlier revision installed
`NotBuiltYetPageComponent` on six surfaces and then ended with unit tests and a spec pass —
so, followed literally, it shipped six permanently-stubbed parent- and staff-facing surfaces
and never demonstrated `#ac:enrolment-appears-on-the-family-calendar`, *"the anchor
requirement"*, end to end.

That is not a staging concern. `.github/workflows/deploy-landings.yml` triggers on
`push: branches: [main]` filtered to `landings/**`, `apps/**`, `libs/**` and deploys to
Cloudflare via `sneat-co/cicd`'s `cf-deploy.yml`. **Every frontend task in this plan
auto-ships to production on merge.** The stub is what users see.

Acceptance: each of the six window surfaces (Tasks 18, 19, 21, 22, 23 and the parent's
detail read from Task 24) renders **live data against the deployed pin**, and
**no `NotBuiltYetPageComponent` remains on any window route** — asserted by a test over the
route table, not by a walkthrough. Then walk the anchor once, for real: confirm a student
onto a weekly lesson in a school Space and see it appear on the nominated family Space's
calendar, attributed to the school, carrying its source back-ref.

Task 29's anonymous smoke walk cannot substitute. It proves a route resolves without an
`NG0xxx`; it is equally green whether the surface is live or stubbed.

### Task 33: `sneat-core-modules` — Path A's parent half: an invited parent claims

**Id:** task-33
**Verifies:** schoolus/family-window#ac:claiming-a-parent-invite-grants-no-space-read
**Depends-On:** 9, 17
**Status:** planning
**Size:** S

The relation-bearing half of Path A, split from Task 9 so that the **mint** can sit
upstream of Task 16 while the **parent** case sits downstream of Task 17, where its AC can
actually pass. Task 9 built the machinery and proved it for `self`; this task points it at
a `parent`/`guardian` subject.

Small, because Task 9 did the hard part. What is left is specific to the relation: the
school invites a parent, they claim, and the Window is created over **their child** — with
the parent's uid still absent from `spaces/{S}.userIDs` and the school's id still absent
from `users/{uid}.spaceIDs`. That pair is the AC, and it is the invariant every other task
in this plan rests on, so assert it here directly rather than by inheritance from Task 9's
`self` test: a `self` claim and a `parent` claim take different branches through the
relation resolution added in Task 17, and only one of them was covered before.

Also here, because it first bites on this path and not on `self`: a claim over a subject
carrying the `restricted` lock must reach Task 12's informed-approval flow **ahead of any
policy check**, and a claim over an adult subject who has claimed their own account
requires that subject's consent as well as the school's (Task 17). Neither applies when
holder and subject are the same person.

## Deferred AC Coverage

- schoolus/family-window#ac:identity-only-card-carries-no-contact-details — the
  **identity-only** teacher tier is deliberately not built in v1 (Task 25, Section B). The
  tier's own requirement is that a family holding a name-and-role-only card reaches that
  teacher **through School Portal**, and no messaging or announcements surface exists
  anywhere in the slice this product composes. Shipping the tier without it hands a family a
  dead end, which is worse than the `front-office` tier it would replace. This AC becomes a
  requirement on the portal-messaging work (doctrine bridge 9), and the two other tiers —
  `direct` and `front-office` — ship in Task 25 and are covered by
  `#ac:teacher-card-carries-professional-fields-only`.

## Open Questions

Ranked. The first three are the ones that can change what gets built; the rest are recorded
so they are not rediscovered.

1. **The design's calendarius write-site census miscounts its own table, its line numbers
   have drifted, and it omits the delete paths.** `WINDOW-MODEL.md:252` says "16 write
   statements … across 10 files"; the table at `:254-258` enumerates **12** distinct files,
   and `origin/main` (`1d5e121` = `backend/v0.8.2`) confirms 12. Line numbers have moved
   since `backend/v0.6.18` — `happening_create.go`'s write is at `:156-157`, not `:128-129`.
   The statement count held and the design's **conclusion** stands. Two things do not: an
   earlier revision of *this* plan "corrected" `happening_create.go` to `:142-143`, which is
   also wrong (that is a commented-out `panic` and a `tx.Insert`) — the correction is now
   `:156-157`; and neither the design nor that revision treated the **two whole-entry
   delete** sites as lifecycle hooks, which is what Task 15's new *happening deleted* row
   exists for. *(engineering — correct the census in `WINDOW-MODEL.md` while Task 15 is
   open; do not let Task 15 depend on it being correct.)*

2. **What signal tells the projector that one participant is confirmed?** *(engineering —
   blocks Task 20's branch, not its fail-closed floor.)* `WithConfirmationMode` is a
   **happening-level mode** that nothing reads; it says how a happening admits people, not
   whether *this* participant got in. Nothing in `calendarius` carries a per-participant
   confirmed/pending state today. Task 20 fails closed without it, which is correct and
   testable, but the branch the AC describes needs the state to exist — and it belongs to
   the Reservation model rather than to this plan.

   *This replaces an earlier Open Question 2 that was withdrawn rather than answered.* That
   question claimed `family-window` and `room-hire-and-enrolment-policy` "contradict each
   other" about whether a family may enrol their own child, and treated it as open. **It was
   not open**: the founder ratified platform OQ6 on 2026-09-02 — both grant directions,
   family path by contact linking, not codes — recorded verbatim at `WINDOW-MODEL.md:577-581`
   and `:587-591`, and again in `RESERVATION-MODEL.md`. So
   `family-window#REQ:family-initiated-enrollment` is **current** and the room-hire text is
   **stale**. There was never a decision to take, only an edit to make, and it is now
   **Task 31** — which lands before Task 21 and which Task 21 depends on. The earlier
   question also misattributed room-hire's *"deliberately not dependent"* passage to its
   Not Doing; it is in Architecture & Dependencies (`:238`).

3. **Does schoolus wait for a `self` consumer to prove the mechanism?** The delivery order
   puts a `self` product first, for a good reason: smallest blast radius, no relation edge,
   no minor's data. Task 16 is in a repo this plan does not own. If that stream does not
   move, the alternatives are to block Task 17 or to prove the projector first on a
   school — a minor's data at the largest blast radius. *(founder / sequencing.)*

4. **What is a parent called, on the wire and on the screen?** The grant policy fails
   closed, so the wire value is `customer` unless a sibling role is ratified into **both**
   `OrdinaryGrantableRoles` and `nonSpaceMemberRoles`. "Customer" is defensible plumbing and
   a poor word to show a parent. Platform Open Question 1; not schoolus' to answer alone.
   Task 9 proceeds on `customer` with a rendered label, which is the document's own
   recommendation.

5. **May a teacher decline being copied into families' Spaces?** Platform Open Question 11,
   and legal as much as product: Task 25 copies a **third party's** data into Spaces that
   third party never chose, and their erasure request must reach every family that ever held
   a card. The sync ruling says nothing about this — how the card behaves is not whether the
   teacher gets a say in it existing.

6. **What escalates an undecided holder, and after how long?** Task 12 models `undecided`
   explicitly because "no silent survival" requires it, but the ratification stops there.
   Until it is answered, an abandoned lock review leaves a visible unresolved task and
   nothing chases it.

7. **Where does `retained` come from?** Section E's third stage is measured in sneat.app,
   which this plan does not touch, and no channel in the fleet is instrumented today. Task 28
   emits two thirds of a bridge. *(engineering / cross-repo.)*

8. **Is a school allowed to see which family Space it is projecting into?** The **window
   record** stores `homeSpaceID` inside the school's own Space. (This question originally
   named Task 5's brief-cache index; that task is superseded, but the disclosure is
   unchanged — the record carried it all along.) It is an opaque id that grants no access,
   but it lets staff infer that two students share a household. Platform Open Question 5 —
   *probably* acceptable, and it should be a decision rather than an accident. **Open
   Question 11 below is this same question, restated with the wave-1 evidence and the
   concrete example**; answer it there.

9. **Is a deterministic `windowID` an acceptable existence leak?** Section D keeps it —
   re-grant idempotence needs it, and it discloses a *relationship*, not a safeguarding
   status — while moving the subject-state document to an unguessable id because that one
   discloses the lock. Both judgements rested on the platform oracle
   (`firestore.rules:4`) still being open.

   **The oracle is now CLOSED, re-verified against `sneat-firebase` `d8dd14e`.** The shared
   helper is `isUserListedOnDoc()` and both it and `sharesSpaceWithUser()` require
   `resource != null`, so a missing document is no longer readable by anybody; the emulator
   suite pins it, including a probe of a computable-but-not-held `windowID`. So the
   compensation is no longer *needed* — but wave 1 kept the unguessable subject-state id
   anyway, as defence in depth on the most sensitive document the module defines, and that
   choice costs nothing. **This question can close**, unless the founder wants the
   relationship leak considered on its own terms rather than as a consequence of the oracle.
   *(security — does not block Task 3, which is safe either way.)*

10. **Two carried items that are not this plan's defects but sit in its path.**
    `RESERVATION-MODEL.md` §9 cites *"`WINDOW-MODEL.md`, §10"*, which does not exist — that
    document's highest section is §9 — so a reader chasing the enrolment↔window boundary
    lands nowhere. And the security programme's two residual `calendarius` findings (the
    `create_happening` nil-deref and the `NewItemRefSameSpace` panic, both addressed in
    `backend/v0.8.2` = `1d5e121`) sit in the repo Tasks 14, 15 and 20 will work in; whoever
    picks those up should read them first rather than rediscover them.

11. **FOUNDER DECISION — is a school allowed to know that two of its students share a
    household?** *(product — not decided here, and the code deliberately keeps it cheap to
    change.)* Platform Open Question 5 asks *"is a school allowed to see which family Space
    it is projecting into? … Probably acceptable; it should be a decision rather than an
    accident."* It is still unratified, and the wave-1 code answers it **"yes" in two
    places** without asking:

    - the window record stores `homeSpaceID` and lives in the school's Space, readable by
      every staff member (`dbo4windowus.WindowDbo`);
    - the school's `spaces/{S}/ext/linkage` document lists every linked family Space, and is
      likewise staff-readable.

    **The example.** Two children at Bright Notes Music, different surnames, in different
    classes. A staff member opens the school's window records and sees both point at the
    same family Space id. They have just learned the two children live in the same
    household — a fact neither family told the school, and which in a separated-parent or
    safeguarding situation may be exactly what nobody wanted disclosed.

    **If the answer is yes**, write it down as ratified and this row closes. **If no**,
    `homeSpaceID` becomes a per-window opaque token rather than the raw Space id. Nothing in
    wave 1 bakes the raw id in beyond the field itself, and no record exists in production
    yet, so the switch is far cheaper now than later — which is the whole reason this is
    recorded before the first caller ships rather than after.

12. **FOUNDER DECISION — should a window that projects nothing still be visible to everyone
    in the holder's home Space?** *(product — not decided here; the current behaviour is
    kept as is and flagged.)* The mirror at `spaces/{F}/ext/windows/grants/{windowID}` is
    readable by **all** members of the home Space through ordinary membership. That is
    deliberate and correct for a `calendar`-scoped window: the projected lessons land in
    that Space anyway, and the privacy floor already warns the holder. The gap is windows
    **without** `calendar` scope — nothing projects, so nothing would otherwise appear, but
    the mirror still does.

    **The example.** Dad holds an *attendance-only* window over his daughter at her school:
    no lessons on the family calendar, just the ability to check whether she showed up.
    Dad's home Space also contains his new partner. She opens the family app and sees a card
    reading *"Bright Notes Music — Emma — parent — attendance"*. She has learned the child's
    name, the school's name, and that dad monitors attendance, from a window that was never
    meant to put anything in front of her.

    **The alternative is buildable**: a mirror for a window with no `calendar` scope carries
    `userIDs: [holderUID]`, which is safe *on the mirror only* because it lives in a Space
    the holder is already a member of. It must **never** be done to the host record, for the
    reason this whole module exists.

13. **Three follow-ups the wave-1 code review surfaced, none of them blocking.**
    *(engineering.)*

    - **The Space-edge document has a measured ceiling.** `SpaceLinkFacade` stores every edge
      of a Space in the single document `spaces/{S}/ext/linkage`, and
      `loadSpaceLinkageRecord` hard-codes that path with no parameterisation — so a
      per-family edge document would be a redesign of a Core primitive and of the ratified
      OQ7 reuse decision, not a local change. Measured: **~289 bytes per edge, so Firestore's
      1 MiB limit lands at roughly 3,600 families**, and long before that every mint is a
      read-modify-write on one shared document, serialising enrolment-day bursts against
      Firestore's ~1 sustained write/sec per document. A large secondary school or a
      multi-site trust exceeds it. Not a wave-1 problem (no volume), but it must be priced
      **before Task 15/16**, and the answer is either "restructure the linkage storage model"
      or "cap the consumer".
    - **`WINDOW-MODEL.md`'s closed set of privileged cross-space writers needs amending.**
      Security floor item 8 lists two (projector, teacher-card sync) and says *"every
      addition to this set is a deliberate amendment to this list"*. Wave 1 adds **two**: the
      home-Space mirror write and the home-Space linkage edge write. Amend it, or the closed
      set quietly stops being closed — which is the exact failure the item's own text warns
      about. It is a `backstage` edit, so it is recorded here rather than made unbidden.
    - **The index-READY obligation transfers intact.** Nothing in wave 1 is reachable from a
      route — `windowus` has no `module.go` and registers no routes — so merging it cannot
      produce a `failed-precondition` in production. The first PR that wires a **reader**
      must prove the three declared indexes read `READY`, and that proof is still blocked on
      the user-gated `gcloud` reauth. Firestore's index merging can serve an equality-only
      two-field query from single-field indexes, so a green staging run would not prove it
      either: check the index **state**, not the query.

---
*This document follows the https://specscore.org/plan-specification*

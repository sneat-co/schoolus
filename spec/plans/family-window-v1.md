---
format: https://specscore.md/plan-specification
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
`sneat-core-modules`; the projector is `calendarius`; the index field is
`sneat-ext-contracts`; the teacher card is `contactus`. `schoolus` is the **first
consumer** and owns the surfaces, the scoped read endpoints and the funnel
instrumentation. Every task below names its repo in its title, because a plan that hides
a cross-repo dependency inside a task body is how a stream discovers on day three that it
cannot finish.

The plan is written **verify-first**. Section A states, for every step of
[`WINDOW-MODEL.md`](https://github.com/sneat-co/backstage/blob/main/WINDOW-MODEL.md)'s
delivery order, what is already on `origin/main` with file:line evidence and what is
genuinely absent. That section is not background: **delivery step 1 is shipped** and
Task 1 records it as complete, while steps 2 through 6 are, without exception,
**zero lines of code today** — verified by exhaustive grep, not by recall.

Two constraints shape the ordering more than anything in the design:

1. **The libraries are correct and production is not.** `sneat-go/go.mod:102` still pins
   `sneat-core-modules v0.65.17`, which predates both read-gate fixes. The batched pin
   bump that activates them is **`sneat-go` PR #1038** — open, founder-approved on
   2026-09-02 (*"1 - approved"*), `autoMergeRequest: null`, so it lands by a deliberate
   merge action and not by itself. **That batch carries delivery step 1 and nothing of this
   plan**: it moves core-modules → v0.69.4, `contactus/backend` → v0.3.0 and
   `calendarius/backend` → v0.8.2, and it does **not touch the `schoolus/backend` pin**
   at all. Anything this plan builds in a backend module therefore lands in production
   only at the **next** batch after it, and every frontend surface must ship an honest
   "not available yet" state in the meantime.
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

**Then the two ways a window starts** (Tasks 9–12). Path A is the invite claim. Path B is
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
depends on a repo it does not own.

**Then the product** (Tasks 18–26). The parent surfaces, read from the mirror; the
projection-target chooser inside School Portal's own branding; enrolment from the family's
own Space; the two revocations as two controls; the staff side; the one scoped read
endpoint that has a store behind it; and the teacher card.

**Then land it** (Tasks 27–30): the pin bump that is a user checkpoint, the funnel
instrumentation the doctrine requires from the day a bridge ships, the gates, and the
spec-truth pass that keeps this board and the Feature tree honest.

Three things are deliberately **absent** from the ordering. There is no Firestore
**rules** task — Section D shows why v1 needs no rules change at all, which is a property
of the invariant rather than luck. There is no money task — Section B says so explicitly.
And there is no task that makes `REQ:teacher-scope` work: it is waived, not satisfied, and
this plan does not pretend otherwise.

## Section A — Verify-first: what already exists on `origin/main`

Every row below was read from `origin/main` in the named repo on 2026-09-02, after
`git fetch`. Where a design claim did not survive checking, the correction is stated
rather than quietly applied.

| Delivery step | Already on `origin/main` | Must be built |
|---|---|---|
| **1a — read gate G1** (uid → `spaces/{S}.userIDs`) | **SHIPPED.** `sneat-core-modules` `invitus/facade4invitus/claim_personal_invite.go:393` gates the append on `grantsSpaceUserID` (`:322`), backed by `nonSpaceMemberRoles = {customer}` (`:308-310`). Commit `19efc25`, first tag **v0.65.22** | nothing |
| **1b — read gate G2** (`S` → `users/{uid}.spaceIDs`) | **SHIPPED (Option A).** `claim_personal_invite.go:443` sets `registersSpaceOnUser := grantsSpaceUserID(...)`; `SetSpaceBrief` executes only inside that branch (`:458-469`) — skipped entirely, not partially suppressed. Test `TestCustomerClaimClosesTheSecondReadGate` at `claim_personal_invite_test.go:1045` (three subtests at `:1097`, `:1112`, `:1123`). Commit `66b305b`, **first tag v0.68.0** (2026-09-02 11:28 +0100) — independently confirmed with `git tag --contains 66b305b` | nothing in code. **Production**: `sneat-go/go.mod:102` pins `v0.65.17`; the hole is live in the deployed fleet until the held batch lands |
| **1c — B′, the unguarded cross-space ref write** | **SHIPPED.** `linkage/facade4linkage/caller_supplied_ref_guard.go:66` `ValidateCallerSuppliedItemRef`, `:89` `ValidateCallerSuppliedRelatedRefs`; refusals wrap `facade.ErrForbidden` → 403 (`:64-65`). Wired at `contactus/backend/facade4contactus/create_contact.go:285` and `calendarius/backend/facade4calendarius/happening_contact_space_guard.go:49`. Tags: core-modules **v0.69.0**, contactus **backend/v0.3.0**, calendarius **backend/v0.7.0** | nothing in code; same deploy gate |
| **1d — audit of uids already granted by a past `customer` claim** | **NOT RUN.** The design records it as blocked on an interactive `gcloud` reauth | Task 2 |
| **2 — Window record, index, port, mirror** | **NOTHING.** Exhaustive grep of `sneat-core-modules` for `WindowDbo`, `WindowAuthority`, `WindowsFor`, `windowus`, `dbo4window`, `facade4window`, `type Window`, and `find -iname '*window*'`: **zero hits**. The only occurrences of the word are prose comments citing this design (`claim_personal_invite_test.go:1106`, `caller_supplied_ref_guard.go:24,32`) | Tasks 3–7 |
| **2 — the Space↔Space edge** | **The primitive exists, unused.** `linkage/facade4linkage/space_links.go`: `SpaceLinkAuthorizer` interface `:41`, `SpaceLinkFacade` `:48`, `NewSpaceLinkFacade` `:53`, `Apply` `:66`, `ApplyTx` `:81`. Storage is the space module doc `spaces/{S}/ext/linkage` (`space_links.go:183` via `NewSpaceModuleKey`). Route `POST /linkage/apply_space_link` (`api4linkage/routes.go:11`). **Zero product consumers** fleet-wide. The only authorizer, `SpaceLinkOwnerAuthorizer` (`space_link_owner_authorizer.go:36`), requires `owner` on **both** endpoint Spaces (`:23`) | Task 8 — the Window's own authorizer. Reuse, but not free reuse |
| **3 — the projector** | **NOTHING.** `homeSpace` / `HomeSpaceID` grep to zero across `calendarius/backend`; `event_happening_projection.go` and `recurring_contract.go` are same-space DBO→contract mappers, not cross-space writers; the single `Window` occurrence is a forward-looking comment at `happening_contact_space_guard.go:22`. No projector exists | Tasks 14–15 |
| **3 — the projection target** | `spaces/{S}/ext/calendarius` = `CalendariusSpaceDbo` with exactly **one** field, `RecurringHappenings map[string]*CalendarHappeningBrief` (`dbo4calendarius/calendarius_space_dbo.go:28-30`). **Still no `singles` map** — re-verified, the only `singles` hits fleet-wide are local variables in two bot services. `CalendarHappeningBrief = HappeningBase + dbo4linkage.WithRelated` (`:10-13`); `HappeningSlot` embeds `WithRelated` too (`slot.go:13-18`) | the projector writes here |
| **3 — where briefs are written** | **16 write statements across 12 files.** The statement count matches the design; the **file** count does not — the design's prose says 10 while **its own table enumerates 12**, and `git grep RecurringHappeningsField` on `origin/main` returns 13 files, one of which is the field declaration. Several of the design's line numbers have also drifted (`happening_create.go` is now `:142-143`, not `:128-129`; `happening_contact_add.go` `:153-160`, not `:146-154`). The shared fallback is `dal4calendarius/worker.go:90-99` inside `RunHappeningSpaceWorker` (`:27-31`), reached from **12 call sites in 11 files**. Partial field-path writes: `update_happening_texts.go:65,76`, `happening_cancel.go:109-113`, `happening_cancel_revoke.go:73-79`, `slot_delete.go:116-119,125-128`, `happening_slot_update.go:108-111`, `happening_contact_add.go:153-160`, `happening_contact_remove.go:107-115` | Task 15 must hook the **partial** paths too, and must enumerate them from the code. **Correction filed** as Open Question 1 |
| **3 — occurrence-level changes** | `HappeningAdjustment` / `SlotAdjustment` (`dbo4calendarius/adjustments.go:11-13`, `:32-35`) stored on `CalendarDayDbo` (`calendar_day.go:24`, `GetAdjustment` `:30`), written by `happening_cancel.go:122-178` and `happening_slot_adjust.go:54,122` | Task 15 |
| **3 — the enrolment handshake** | `WithConfirmationMode` (`auto` \| `manual`) exists at `dbo4calendarius/confirmation_mode.go:11-22`, embedded at `happening_dbo.go:28`, validated at `:57` — and **`grep "ConfirmationMode =="` returns zero hits**. It is stored and read by nothing | the Reservation model owns enforcement. See Open Question 2 |
| **4 — a `self` consumer proven end to end** | nothing, in any product | Task 16 |
| **5 — the `parent`/`guardian` relation** | nothing. `RelatedAsParent` / `RelatedAsChild` exist (`contactus/backend/facade4contactus/get_related_contacts.go:15-16`) but `GetRelatedContacts` is single-space (`:37` strips the space prefix) | Task 17. Note §5's simplification: every edge the port reads lives inside the host Space, so no cross-space relation query is needed for v1 |
| **6 — scoped read endpoints** | nothing. `schoolus/backend/api4schoolus/routes.go:11-14` registers four POSTs and **no reads**. GET precedent for a scoped read exists in `invitus/api4invitus/routes.go:8-9` | Task 24 — one endpoint |
| **the teacher card** | **nothing copies a contact between Spaces.** `CopyContact` greps to zero across `contactus`, `sneat-ext-contracts` and `sneat-core-modules`. The carriers exist: `WithMultiSpaceContacts` (`sneat-ext-contracts/contactus/contactusmodels/briefs4contactus/with_contacts.go:71`), `SetContactBrief` `:108`, `AddContact` `:154`, keyed by `dbmodels.NewSpaceItemID` (`sneat-go-core/models/dbmodels/space_item_ids.go:14-16`) | Task 25 |
| **the `restricted` lock** | **nothing.** `contactus` greps to zero for `restricted`, `lock`, `Locked`, `staffOnly` | Task 12 |
| **schoolus frontend** | register wizard (sneat-specs decision 0006) at `apps/schoolus-app/src/app/app.routes.ts:46-91`; the **unguarded** invite landing `join/:spaceType` mounting the shared `JoinSpacePageComponent` at `:32-37`; space routes in `libs/extensions/schoolus/ui/src/lib/schoolus-routing.ts`; `NotBuiltYetPageComponent` at `pages/not-built-yet/not-built-yet-page.component.ts:91`; prod-smoke `ROUTES` at `apps/schoolus-app-e2e/src/prod-smoke.spec.ts:38-67` | Tasks 18–23, 29 |
| **schoolus backend** | module `github.com/sneat-co/schoolus/backend`; pins `sneat-core-modules v0.68.1` (`backend/go.mod:10`) — **already past v0.68.0**. `EnrolmentDbo`, `ClassDbo`, `AttendanceDbo`, `GradeDbo` each embed `dbmodels.WithSpaceIDs`. **No Go dependency on `contactus` or `calendarius` at all** — cross-references are bare string ids | Task 24 |
| **Firestore** | `sneat-firebase/firebase/firestore.rules`, 52 lines: G1 at `:25-27`, catch-all G2 at `:48-50`, helpers at `:3-8`, `:10-14`, `:16-20`. **No `allow write` anywhere** — every write is already server-side. `firebase/firestore.indexes.json`: **4** composite indexes, collection groups `happenings` and `qualificationStates` only | Task 13 — three new index entries. **Zero rules changes** (Section D) |
| **funnel** | `FC-school-portal-calendarius-01` is registered in `backstage/docs/architecture/funnel-map.md` as *planned*. That file states plainly: *"No channel is instrumented … including the `live` one."* No event-name convention exists anywhere | Task 28 — see Section E |
| **the analytics sink** | `IAnalyticsService.logEvent(eventName, eventParams?)` and the `AnalyticsService` injection token, `sneat-libs/libs/core/src/lib/analytics.interface.ts:14-31`, already injected across `@sneat/auth-core` and `@sneat/auth-ui` | Task 28 reuses it — no new transport |

## Section B — What is deliberately not in v1, and why

| Not in v1 | Why |
|---|---|
| **Money, in every form** | No wallet, no settlement, no ledger, no `paymentus` rail, no charge and no refund. The `billing` scope value exists in the vocabulary and the authority port denies it, because there is no fee store to read. `Prices` and `WithSlotPricing` cross the projection as **display data** only — that is the family-budget bridge's raw material, not a transaction. **The fleet's 100%-coverage money gate therefore does not apply to any task in this plan**, and this row exists so a reviewer does not have to infer that. |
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
| Analytics | `IAnalyticsService.logEvent` / `AnalyticsService` token (`sneat-libs/libs/core/src/lib/analytics.interface.ts:14-31`) | no funnel **event names** exist fleet-wide (Section E) |
| Go tests | `sneatcoretesting.NewMemoryDB()` (`sneat-go-core/sneatcoretesting/memory_db.go:37`), already used in this repo at `backend/facade4schoolus/create_class_test.go:28` | none |

## Section D — Firestore: indexes before readers, and why v1 changes no rules

**Rules: no change, and that is structural rather than lucky.** Every document a window
holder must read lives in a Space they are **already a member of**, so gate G1
(`firestore.rules:25-27`) already grants it:

- the **mirror** at `spaces/{F}/ext/windows/**` — the holder is a member of `F`;
- the **projected briefs** at `spaces/{F}/ext/calendarius` — same Space, same grant, and
  this is precisely why projection was chosen over live cross-space reads;
- the **Window record** at `spaces/{S}/ext/windows/**` — read by school **staff**, who are
  members of `S`. The holder must not read it and cannot: they are absent from
  `S.userIDs`, and the record deliberately carries **no `spaceIDs` field**, so G2
  (`firestore.rules:48-50`) can never surface it either. Task 3 makes that a test.

Writes need no rules work either: the deployed rules contain **no `allow write` clause at
all**, so every mutation in this plan is authenticated HTTP by construction.

> **Checkpoint, not a prohibition.** If any task finds it needs a rules change, that is a
> **founder checkpoint and cannot ride a merge**: `sneat-firebase`'s
> `.github/workflows/deploy-firestore-rules.yml` is `workflow_dispatch`-only with a
> `dry_run` input **defaulting to `true`**, so a human must dispatch it and explicitly
> turn the dry run off. Raise it; do not design around it.

**Indexes: declared before the reading code, in a separate merge.** `sneat-firebase`'s
`deploy-firestore-indexes.yml` fires on push to `main` filtered to
`firebase/firestore.indexes.json`, so an index merged **with** its reader is an index that
does not exist when the reader first runs. Task 13 lands first, alone. Three composite
entries, all `queryScope: COLLECTION` on collection group `windows`
(`spaces/{S}/ext/windows/windows`):

| Query | Fields | Read by |
|---|---|---|
| the caller's active windows in this school | `holderUserID` ASC, `status` ASC | `WindowsFor` (Task 4) |
| every holder of one subject | `subjectContactID` ASC, `status` ASC | the lock's per-holder review (Task 12), erasure fan-out (Task 7) |
| the school's pending grant queue | `status` ASC, `grantedAt` ASC | staff approval surface (Task 23) |

The mirror's own client query is a single `where('status','==','active')` in the family
Space and needs no composite entry. **If Task 6 adds a second predicate or an `orderBy`,
its index is Task 13's to declare first** — that is the rule, not a preference.

## Section E — Funnel instrumentation

This Feature is funnel channel **`FC-school-portal-calendarius-01`**, and bridge **1** of
the nine value-first bridges in
[`ECOSYSTEM-FUNNEL.md`](https://github.com/sneat-co/backstage/blob/main/ECOSYSTEM-FUNNEL.md)
— *"calendar identity: your school calendar **is** your personal sneat.app calendar"*. The
[funnel map](https://github.com/sneat-co/backstage/blob/main/docs/architecture/funnel-map.md)
already carries the channel row and the other four school-portal channels; this plan
**references** them and duplicates none.

Two findings shape Task 28, and the second is the awkward one:

1. The doctrine's measurement vocabulary is fixed — a **bridge** is measured
   `offered → taken → retained`; a product-to-product **hand-off** is measured
   `offered → opened → converted`. That is ADR 0021's, restated in
   `docs/standards/funnel-channels-format.md`. This is a bridge, so it is the first triple.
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

> **The AC is satisfied in the library and NOT in production.** `sneat-go/go.mod:102`
> pins `v0.65.17`. Until the held batch lands, a `customer` claim in the deployed fleet
> still yields whole-subtree read through G2. **No window surface may be released to
> production before Task 27** — doing so would ship exactly the false containment story
> this design exists to prevent.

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
**Status:** planning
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

Two assertions belong in this task's tests, not in a review comment:

1. **The record carries no `spaceIDs` field**, so gate G2 can never surface it. Assert on
   the serialised form, not on the struct, or a later embedded mixin reintroduces it.
2. **An unrecognised scope string is refused**, with the refusal covering both the parse
   and the authority check.

Also here: the per-subject state document at
`spaces/{S}/ext/windows/subjects/{subjectContactID}` — the seat the `restricted` lock
(Task 12) fills. It is host-side authoritative state like the windows themselves, and it
hangs off the **subject** rather than off one relationship, because it is a statement about
the child.

Tests use `sneatcoretesting.NewMemoryDB()` (`sneat-go-core/sneatcoretesting/memory_db.go:37`),
whose strict Firestore profile fails a transaction that reads after its first write — so
**hoist every read above every write**, as `linkage/facade4linkage/space_links_test.go:202`
does.

### Task 4: `sneat-core-modules` — the `WindowAuthority` port, `self` relation only

**Id:** task-4
**Verifies:** schoolus/family-window#ac:parent-cannot-reach-another-family
**Depends-On:** 3, 13
**Status:** planning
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

### Task 5: `sneat-ext-contracts` + `sneat-core-modules` — the host-side index

**Id:** task-5
**Verifies:** schoolus/family-window#ac:enrolment-appears-on-the-family-calendar
**Depends-On:** 3
**Status:** planning
**Size:** M

A minimal `{homeSpaceID, status}` **list** on the subject's contact brief in the host
Space's contactus module document. It exists for exactly one reason: the projector must
answer *"who wants this happening?"* at write time, and
`spaces/{S}/ext/contactus` is already loaded in that transaction — the index costs zero
extra reads.

The field goes on `briefs4contactus.ContactBrief` in **`sneat-ext-contracts`**, and
`windowus` writes it by field-path update. That is deliberate and it is the reason this
task spans two repos rather than three: `sneat-core-modules` already imports
`briefs4contactus`, so it can write the brief without a dependency on `contactus/backend`,
which it could not have anyway (the dependency runs the other way).

It is a **brief cache in the platform's established sense**: rebuilt from the record, never
the other way round, and never written by any actor other than `windowus`. A list, not a
value — a subject projecting into several home Spaces is the shape multi-holder support
already needs.

### Task 6: `sneat-core-modules` — the home-Space mirror and the `suppressed` flag

**Id:** task-6
**Verifies:** schoolus/family-window#ac:holder-can-stop-the-projection
**Depends-On:** 3
**Status:** planning
**Size:** M

The mirror in the holder's home Space, carrying enough to render the parent's index
surface without any endpoint: the host Space's id and display title, the subject's display
name, the granted scope, the status, and a `suppressed` flag.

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
**Depends-On:** 5, 6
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
**Status:** planning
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

### Task 9: `sneat-core-modules` — Path A: a claim mints a Window, and re-claim idempotence

**Id:** task-9
**Verifies:** schoolus/family-window#ac:claiming-a-parent-invite-grants-no-space-read
**Depends-On:** 3, 8
**Status:** planning
**Size:** M

The host-initiated path: the school invites, the parent claims, the Window is created —
with the parent's uid still absent from `spaces/{S}.userIDs` and the school's id still
absent from `users/{uid}.spaceIDs`.

The wire role stays **`customer`**. It is already in both `OrdinaryGrantableRoles` and
`nonSpaceMemberRoles`, and the grant policy fails closed, so any other string is refused
everywhere until ratified. Products render their own label over it (Open Question 4).

**The idempotence key is the work.** `claim_personal_invite.go:444-456`'s early return is
gated on `registersSpaceOnUser` and consults `GetUserSpaceInfoByID`, which a non-member
claim never writes. The code comment there already names the replacement — the invite's own
`accepted` status plus per-write idempotence — and this task must make that true for the
Window mint as well, so a double-claimed invite yields one window and not two. The
deterministic `windowID` from Task 3 does half of it; assert the other half with a
re-claim test.

Path A is also where the projection target must be **chosen rather than derived** (Task 19
builds the surface); this task must refuse to create a window with an unset `homeSpaceID`
rather than silently defaulting to `GetFamilySpaceID`, which returns the *first* family
Space and is wrong for a separated parent or a grandparent.

### Task 10: `sneat-core-modules` + `contactus` — Path B: the two-sided contact-link chain

**Id:** task-10
**Verifies:** schoolus/family-window#ac:family-enrols-from-their-own-space
**Depends-On:** 8, 9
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
**Depends-On:** 10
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
**Status:** planning
**Size:** S

Add the three composite entries from Section D to `firebase/firestore.indexes.json`, in a
merge of their own, **before** Tasks 4, 7, 12 and 23 ship the code that runs the queries.
The file currently declares four composite indexes across two collection groups
(`happenings`, `qualificationStates`) and nothing for anything in this plan.

`deploy-firestore-indexes.yml` fires on push to `main` filtered to this file, so merging
this task **is** the deploy. Confirm the run went green before the readers merge — an
index that is still building answers a query with a failure, and the failure surfaces as a
parent seeing nothing rather than as an error anyone notices.

No rules change accompanies this (Section D). If a later task discovers it needs one, that
is a founder checkpoint, not an addendum here.

### Task 14: `calendarius` — the projector, with the privacy floor as executable tests

**Id:** task-14
**Verifies:** schoolus/family-window#ac:no-other-child-in-the-projection
**Depends-On:** 4, 5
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
Projected: `Title`, `Type`, `Kind`, `Status`, `Levels`, slot timing, slot `locations`, slot
`pricing`, `Prices`, `Cancellation.at`. **Not** projected: `Summary`, `Cancellation.by` (a
staff UID), `Cancellation.reason` (teacher free text), `Ext` wholesale, and — the line that
matters most — **`related` at both the happening level and every slot level**.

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
| window revoked or suppressed | delete this window's projections; `suppressed` is read from the mirror before every write |

> **Do not hook only the full-overwrite sites.** Section A's third calendarius row is the
> trap: *occurrence moved or cancelled* and *slot changed* are precisely the **partial**
> field-path write paths — `happening_cancel.go:109-113`, `happening_cancel_revoke.go:73-79`,
> `slot_delete.go:116-119,125-128`, `happening_slot_update.go:108-111`,
> `happening_contact_add.go:153-160`, `happening_contact_remove.go:107-115`. A projector
> hooked at `dal4calendarius/worker.go:90-99` alone will propagate creates and edits and
> silently miss every cancellation.

Enumerate the hook points from the code rather than from this list, and add a test that
fails when a new brief-write site appears unhooked — 16 statements across 12 files is
already one more file than the design records, and it will grow again.

### Task 16: `communitycentrum` — prove the mechanism on a `self` consumer

**Id:** task-16
**Verifies:** schoolus/family-window#ac:enrolment-appears-on-the-family-calendar
**Depends-On:** 15
**Status:** planning
**Size:** M

One `self`-relation consumer, end to end, before the mechanism is pointed at a minor's
data. A community centre projecting "Tuesday pottery" — a **recurring activity** —
exercises the record, the port, the index, the mirror, the projector, the privacy floor and
the lifecycle at the smallest blast radius there is: holder and subject are one contact, no
relation edge to resolve, no child involved.

`gametable` is the equally valid alternative. A room or venue **booking** is not: it is
`HappeningKindBooking`, single by definition, and cannot project at all.

> **This task is in a repo this plan does not own**, and that is the honest statement of
> the risk rather than a reason to skip it. If the `self` stream does not move, the choice
> is between blocking Task 17 and proving the mechanism first on a school — which means a
> minor's data at the largest blast radius. That is a founder call, and it is Open
> Question 3, not something this plan decides by omission.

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

Read `sneat-club`'s `backend/const4sneatclub/module.go` before starting. Its dual-role
caveat is the one a schoolus build will get wrong: a parent who also coaches (or teaches)
**is** a member, gate G1 gives them the whole subtree, and their Window constrains nothing.
Do not write code or copy implying otherwise.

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
empty states, or the difference between "not found" and "not permitted". Until Task 27
lands the pin bump, the surface renders `NotBuiltYetPageComponent`
(`not-built-yet-page.component.ts:91`) with honest copy: no fixtures, no seeded parent, no
demo child.

### Task 19: `schoolus` — the projection-target chooser, in the school's own branding

**Id:** task-19
**Verifies:** schoolus/family-window#ac:target-is-chosen-in-the-school-branded-surface
**Depends-On:** 9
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
  `GetFamilySpaceID`, which returns the *first* family Space.
- **The members of the target Space are shown before the choice is confirmed.** A
  projection lands in a Space, not an inbox: everyone in it sees the child's schedule and
  the school's prices, including an ex-partner or a lodger. Disclose that in plain language
  at consent time, not in a tooltip.
- **No projection is written until a choice is made.**
- On Path B there is nothing to ask — the family enrolled *from* a Space and the link names
  it. Do not build a chooser there.

### Task 20: `schoolus` — pending enrolments do not project

**Id:** task-20
**Verifies:** schoolus/family-window#ac:pending-enrolment-does-not-project
**Depends-On:** 14, 19
**Status:** planning
**Size:** S

The whole of the enrolment handshake, and no more of it: **the projector keys on confirmed
participation only.** A pending enrolment — awaiting approval under the school's policy —
projects nothing; when a human approves it, it appears.

Small, and separate, because it is the one thing this Feature consumes from the
enrolment-policy capability and the one thing a reviewer must be able to check in
isolation. Everything else about policy — eligibility constraints, where date of birth comes
from, how a refusal is worded — belongs to the Reservation model and is
[room-hire-and-enrolment-policy](../features/schoolus/room-hire-and-enrolment-policy/README.md)'s,
not this plan's. See Open Question 2 for the boundary question that raises.

### Task 21: `schoolus` — enrol from your own family Space

**Id:** task-21
**Verifies:** schoolus/family-window#ac:family-asserted-link-is-not-authority
**Depends-On:** 11, 19
**Status:** planning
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
**Size:** M

The one place this design deliberately **forks** person data, against the platform's
"reference, never fork" discipline, justified by what a family actually needs: the teacher
in their own address book, searchable, usable from the phone, and still there after the
child leaves. Nothing else in this plan forks a record and nothing else should.

Nothing copies a contact between Spaces today (Section A) — this is genuinely new code over
existing carriers (`WithMultiSpaceContacts`, `SetContactBrief`, `AddContact`).

**The allow-list is the platform's §4c and is not restated here.** An earlier draft of the
Feature listed six denied fields where §4c denies eleven, and a reader working from the
short list would have concluded the missing five were permitted — that is the drift the
Feature's Summary promises not to introduce, and this plan will not reintroduce it in a task
body. Implement against §4c. **One rule is repeated because a reviewer must be able to check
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

### Task 27: `sneat-go` — the pin bump that activates any of this in production

**Id:** task-27
**Verifies:** schoolus/family-window#ac:enrolment-appears-on-the-family-calendar
**Depends-On:** 7, 15, 24, 26
**Status:** blocked
**Size:** S

**Read this before assuming a batch exists for this work.** `sneat-go` PR **#1038** is open
and founder-approved (*"1 - approved"*, 2026-09-02), with `autoMergeRequest: null` and
`mergeStateStatus: BLOCKED` — it lands by a deliberate merge action. It bumps
`sneat-core-modules` v0.65.17 → v0.69.4, `contactus/backend` v0.1.14 → v0.3.0 and
`calendarius/backend` v0.6.5 → v0.8.2. Those are **delivery step 1's** fixes. It contains
**no window code**, because none exists yet, and its diff does **not touch the
`schoolus/backend` pin** at all — verified against the PR diff, not its description.

So this plan's backend lands at the **next** batch after #1038, and this task is that batch:
the core-modules tag carrying `windowus`, the calendarius tag carrying the projector, the
contactus tag carrying the teacher card and its sync, and the `schoolus/backend` tag
carrying the scoped endpoint. It is **user-gated** in the same way #1038 is; do not merge it
as a consequence of finishing Task 26.

Until it lands, every frontend surface in Tasks 18–23 ships the honest-unavailable state,
and **no window surface is released to production**. That gate is not this task's alone: the
deployed fleet still has read gate 2 open until **#1038 itself merges**, so a window surface
released before that would ship precisely the false containment story the design exists to
prevent. Two batches, in order, and neither is this stream's to force.

### Task 28: `schoolus` — funnel instrumentation for bridge 1

**Id:** task-28
**Verifies:** schoolus/family-window#ac:target-is-chosen-in-the-school-branded-surface
**Depends-On:** 19, 21
**Status:** planning
**Size:** S

Emit `funnel_bridge_offered` and `funnel_bridge_taken` at the points and with the parameters
Section E defines, through the existing `AnalyticsService` token
(`sneat-libs/libs/core/src/lib/analytics.interface.ts:14-31`) — no new transport, no second
taxonomy.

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
- **Resolve the cross-reference with
  [room-hire-and-enrolment-policy](../features/schoolus/room-hire-and-enrolment-policy/README.md)**
  — see Open Question 2. Whichever way it goes, one of the two Features is currently
  stating something the other contradicts, and that is not a documentation problem for
  long.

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

1. **The design's calendarius write-site census miscounts its own table, and its line
   numbers have drifted.** `WINDOW-MODEL.md` says "16 write statements … across 10 files";
   the table immediately below it enumerates **12** distinct files, and `origin/main`
   confirms 12. Several cited line numbers have moved since `backend/v0.6.18`
   (`happening_create.go:128-129` → `:142-143`; `happening_contact_add.go:146-154` →
   `:153-160`). The statement count held and the design's **conclusion** — that a projector
   hooked only at the full-overwrite sites misses every cancellation — stands unchanged. But
   a build agent taking the hook points from the prose rather than from the code will work
   from a wrong file count and stale offsets. *(engineering — correct the census in
   `WINDOW-MODEL.md` while Task 15 is open; do not let Task 15 depend on it being correct.)*

2. **Two Features in this repo disagree about whether a family may enrol their own child.**
   `family-window#REQ:family-initiated-enrollment` requires it, and §3b specifies the
   mechanism. `room-hire-and-enrolment-policy` says the opposite in its Not Doing:
   *"Deciding how a non-member's right to act for a subject is established … the caller→subject
   link is still open … Until it is answered, enrolments here are entered by staff"*, and it
   states it is *"deliberately not dependent"* on the Window model. Both cannot be current.
   The Window model appears to be the answer that room-hire defers to, and Path B's
   confirmation explicitly rides enrolment's own `confirmationMode` — which is the
   Reservation model's field. So the dependency exists in one direction at least. *(architecture
   — needs a decision naming which document is authoritative, and an amendment to the other.
   Blocks nothing before Task 20, and blocks Task 21 squarely.)*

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

8. **Is a school allowed to see which family Space it is projecting into?** Task 5's index
   necessarily stores a `homeSpaceID` inside the school's own Space. It is an opaque id that
   grants no access, but it lets staff infer that two students share a household. Platform
   Open Question 5 — *probably* acceptable, and it should be a decision rather than an
   accident.

---
*This document follows the https://specscore.md/plan-specification*

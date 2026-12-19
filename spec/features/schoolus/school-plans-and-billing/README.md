---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: School plans and billing

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-plans-and-billing?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-plans-and-billing?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-plans-and-billing?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-plans-and-billing?op=request-change) |
**Status:** Draft
**Date:** 2026-09-10
**Owner:** alex
**Source Ideas:** [school-portal](https://github.com/sneat-co/backstage/blob/main/spec/ideas/school-portal.md)
**Supersedes:** —

## Summary

Free/Pro/Business plans, a 3-day Stripe trial on either paid tier, a server-side
staff-seat cap, and an upgrade path for a school that already exists. This Feature
is the pricing source of truth: [school-landing](../school-landing/README.md)'s
`REQ:pricing-claim-stays-true` points here rather than typing figures a second time.

## Problem

Founder decisions, verbatim (2026-09-10):

> Business adds:
> * Free plan is single staff member
>    * Pro subscription - up to 9 staff members
>    * Business - 99 euro/month for unlimited staff members
>    * 2 months free with yearly subscription on any plan.
>    * Free 1 month trial on any plan.
> * The school's own subdomain, for example \<slug\>.school-portal.app
> * parent and student portals when they ship
> * priority support from the School Portal team
> * a "supports development" line

Same day, refining the above: "Let's do Pro 20 eur/month." / "Pro and busess
[sic] differ only in number of staff for now" — no feature list splits the two
paid tiers, only the seat cap and the price do — / "3-day Stripe trial" (this
**supersedes** the "Free 1 month trial on any plan" line above) / "yes, we need
upgrade path". The standing catalogue rule (`sneat-co/paymentus`) is same-numeral
pricing in USD and EUR — Stripe presents the buyer's currency by location — and
yearly is priced at ten months.

What exists today falls short of this in four concrete ways, each grepped and cited
rather than assumed:

**1. Nothing in this product gates anything on a plan.** `grep -rniE "\bplan\b"
apps/schoolus-app/src backend` turns up exactly one product concept named "plan":
the registration wizard's `/register/plan` step. No file in `backend/` (this repo)
mentions a plan, a seat, a quota or a limit at all — confirmed by a second grep for
`seat|quota|plan` across `backend/api4schoolus`, `facade4schoolus`, `dal4schoolus`,
`dbo4schoolus`: zero hits. A school can add an unbounded number of teachers today
regardless of what it has or has not paid for.

**2. The only checkout entry sells one flat tier at the wrong price, and only
inside the registration wizard.** `apps/schoolus-app/src/app/register/register-plan-page.component.ts`
is Step 3 of the `/register` wizard. Its `constructor()` calls
`loadRegisteredResult()` (`registration-draft.service.ts`) — a `sessionStorage`
read of the school just created in the **same browser tab** during the **same
session** — and redirects to `/register/start` if that is empty (lines 178-182).
There is no route that opens plan selection for a school the account already
manages: `apps/schoolus-app/src/app/app.routes.ts` mounts `plan` only under
`register/`, and no route under `space/:spaceType/:spaceID` (`schoolus-space.routes.ts`,
`libs/extensions/schoolus/ui/src/lib/schoolus-routing.ts`) does anything with plans
at all. The template itself (lines 91-121) renders one card, hardcoded "Business",
sourced from `sneat-co/paymentus` `backend/subscriptions/catalog.go`'s current
`schoolus-business` / `schoolus-business-annual` entries — **$15/month or
$99/year**, the price GameTable's storefront happened to ship at (decision 0006),
not the founder's $20/€20 and $99/€99 above. `checkout.service.ts`'s
`CheckoutPlanFacts.currency` is fetched but never read: `price()` (line 197-198)
hardcodes a `$` prefix regardless of `plan.currency`, so even a European buyer
seeing a Stripe-localised EUR charge would read a dollar sign on this page first.

**3. The provisioner and the catalogue do not yet know about Pro.**
`sneat-co/sneat-go` `pkg/modules/checkout/provisioner.go`'s
`planByEntitlementPlanID` map (lines 92-107) maps `schoolus-business` and
`schoolus-business-annual` to `plans.Business` and stops there — no
`schoolus-pro*` entry exists on `main` (confirmed: `git log --oneline
main..feat/provision-schoolus-pro` is empty — the branch exists but carries no
commits yet). `sneat-co/paymentus` `backend/subscriptions/catalog.go` on `main`
sells only `schoolus-business`/`schoolus-business-annual` at the old GameTable
price; a sibling worktree at
`sneat-co/paymentus/.worktrees/schoolus-tiers-and-trial/backend/subscriptions/catalog.go`
already carries the target shape — `schoolus-pro` ($20/month, `TrialDays: 3`,
`StaffSeats: 9`), `schoolus-pro-annual` ($200/year), `schoolus-business` bumped to
$99/month, `schoolus-business-annual` to $990/year, both with `TrialDays: 3` and
`StaffSeats: 0` (0 means unlimited) — but it is an uncommitted, unmerged parallel
PR, not something this Feature can assume has landed.

**4. There is no way to read a space's current plan over HTTP at all.**
`sneat-go/pkg/modules/checkout/module.go`'s own doc comment enumerates every route
under `/v0/checkout/`: `config`, `session`, `session-status`, `webhook/{mode}`,
`health`. None of them takes a `spaceID` and returns its plan. The plan itself
lives in a store the checkout webhook writes to
(`plans.SetPlan(ctx, p.store, rec.SpaceID, plan)`, `provisioner.go:161`) but nothing
reads back — a real gap for stage 5 below, where an owner needs to see what their
school already has before being offered an upgrade.

## Behavior

**The school admin's story.** Maria runs a four-teacher music academy. She
registers her school through the existing wizard; on the plan step she sees Free
(1 staff — herself, the owner), Pro (up to 9 staff, $20/month or $200/year) and
Business (unlimited staff, $99/month or $990/year), each carrying a 3-day free
trial, prices shown in the euros Stripe will actually charge her. She continues
with Free for now — Free is simply what she already is — and starts adding her
first teacher. When she tries to invite her second teacher, the app refuses with an
upgrade prompt, not a server error. She buys Pro, gets a card-collecting 3-day
trial, and her staff cap rises immediately — she can invite the rest of her
teachers today, not in three days. Eleven months later, having grown past nine
teachers, she opens her own school's plan page from its home screen — no
re-registration — and moves to Business.

### Stage 1 — the plan page tells the truth about three tiers

#### REQ: three-tier-plan-page

**Observable good result:** every visitor to plan selection — registering or
upgrading — sees Free (1 staff), Pro (up to 9 staff, $20/month or $200/year) and
Business (unlimited staff, $99/month or $990/year), each figure sourced live from
`GET /v0/checkout/config`'s `plans` array (never hand-typed into the Angular
template), with a monthly/annual toggle per paid tier mirroring the existing
`ion-segment` pattern in `register-plan-page.component.ts`.

The page MUST render exactly the plans `/v0/checkout/config?site=schoolus` returns
for the `schoolus` site — it MUST NOT hardcode a plan name, price or seat count.
Today's page satisfies this for the single tier it knows about (`monthly`/`annual`
signals sourced from `config.plans`); extending it to a second paid tier is a
template change, not an architecture change, since `CheckoutPlanFacts` already
carries `id`/`label`/`amount`/`currency`/`interval` per plan.

#### REQ: trial-disclosed

**Observable good result:** before paying, the visitor is told a 3-day free trial
applies and that Stripe collects the card today (per `TrialDays: 3`'s own
comment in the target `catalog.go`: "The card is still collected on the checkout
page, so the subscription bills itself when the trial ends and nobody has to come
back"). The buy button copy or adjacent note MUST say so for both Pro and Business,
monthly and annual — not just implicitly rely on Stripe's own checkout-page trial
notice, which the visitor sees only after clicking "Continue".

#### REQ: buyer-currency-shown

**Observable good result:** a euro-region buyer sees euro figures; a dollar-region
buyer sees dollar figures — matching Stripe's own localised presentation on the
embedded checkout page that opens next, so the two screens never disagree.

`price()` (`register-plan-page.component.ts:197-198`) MUST render the symbol or
code implied by `plan.currency`, not a hardcoded `$`. This is a defect in the
current single-tier page, not new-tier scope creep: fixing it is required for the
"same-numeral pricing in USD and EUR" catalogue rule to be honest on screen rather
than merely honest in Stripe's own checkout.

#### REQ: honest-extra-lines

**Observable good result:** the four extra lines the founder named — the school's
own subdomain, parent/student portals, priority support, and a "supports
development" line — appear on the paid tiers without claiming anything not yet
true.

- The subdomain (`<slug>.school-portal.app`) and the parent/student portals are
  **not built** — [school-landing](../school-landing/README.md)'s
  `REQ:correct-address-claim` and `REQ:no-portal-claims` already forbid claiming
  either as live on the marketing site, and this plan page MUST NOT contradict
  that: both MUST render with the same "coming" framing school-landing uses
  (`status="soon"`), never as available today.
- Priority support and the "supports development" line apply **identically** to
  Pro and Business — "Pro and busess [sic] differ only in number of staff for
  now" — and MUST NOT be split or tiered between them.
- Priority support copy MUST NOT imply a mechanism that does not exist (a
  guaranteed response time, a dedicated channel) — the same
  `REQ:no-false-live-claims` discipline school-landing applies to the marketing
  site applies here: this Feature specifies the plan page's copy only, not a
  support-ticketing system, and the copy must not read as though one exists.

### Stage 2 — checkout and return reflect whichever plan was actually bought

#### REQ: return-page-names-the-real-plan

**Observable good result:** buying Pro shows "Pro is active"; buying Business
shows "Business is active" — the payer is never told they bought something else.

This stage's *mechanism* — embedded Stripe Checkout opened by `checkout.service.ts`,
server-verified status read back by `register-return-page.component.ts` via
`GET /v0/checkout/session-status` — already exists and needs no new design. Its
copy does not yet support a second paid tier: the success state
(`register-return-page.component.ts:65-66`) is a literal string, "🎉 Business is
active", not derived from `status.plan` (which `CheckoutSessionStatus` already
carries, line 38 of `checkout.service.ts`). This MUST be fixed to name the plan
that was actually purchased.

#### REQ: trial-state-disclosed-at-return

**Observable good result:** a payer who is on a 3-day trial is told so, distinctly
from a payer whose card has already been charged.

Stripe's subscription `status` is `trialing` for the first three days and `active`
once the trial converts; `session-status` MUST surface which, and the return page
MUST say something different for the two — today it renders "🎉 \<Plan\> is
active" for both, which is not false (the plan **is** active during trialing, see
Stage 6) but is not the whole truth either: it never mentions the trial or when
billing starts.

### Stage 3 — a live purchase provisions the space's real plan

#### REQ: provisioning-sets-schoolus-plan

**Observable good result:** a genuine purchase — live-mode only — changes the
school Space's actual plan record, read the same way every other product on the
platform reads it.

`sneat-go/pkg/modules/checkout/provisioner.go`'s `entitlementProvisioner` already
does this product-neutrally: `EntitlementChanged` resolves `plans.Plan` from
`planByEntitlementPlanID` and calls `plans.SetPlan(ctx, p.store, rec.SpaceID,
plan)` (`provisioner.go:161`), gated by `mayProvision` to **live purchases only**
(`mode == subscriptions.ModeLive`; test-mode is opt-in per deployment via
`CHECKOUT_PROVISION_TEST_MODE`, off by default — `provisioner.go:76-79`). This
Feature's obligation is narrower than building that mechanism: it is landing the
missing map entries. `planByEntitlementPlanID` MUST gain `schoolus-pro` and
`schoolus-pro-annual` → `plans.Pro` (today only the two `schoolus-business*` keys
exist), and the `sneat-co/paymentus` catalogue MUST carry the founder's actual
numbers — both already drafted, uncommitted, in
`sneat-go`'s `feat/provision-schoolus-pro` branch (currently empty) and
`paymentus`'s `.worktrees/schoolus-tiers-and-trial` worktree respectively; this
Feature does not re-litigate their shape, only requires that they land before
Stage 1's Pro tier can actually be bought.

A cancelled, unpaid, or never-completed subscription MUST return the space to
`plans.Free` — `planForEntitlement` already does this (`provisioner.go:112-121`:
any status outside `entitledStatuses` — `active`, `trialing`, `past_due` — resolves
to `plans.Free`). This is existing, product-neutral behavior this Feature relies on
rather than re-specifies.

### Stage 4 — the seat limit is enforced where the write happens, not only where it is offered

#### REQ: staff-add-endpoints-named

Two different endpoints can grow a school's Teachers roster today, and **both**
MUST be gated — gating only one leaves the seat cap a suggestion the other button
bypasses entirely.

- `POST /v0/contactus/create_member` — the [staff-invites](../staff-invites/README.md)
  chain's first call, invoked from `invite/:role` (role fixed to `teacher`,
  `schoolus-routing.ts:165-172`). Registered in `sneat-co/contactus`
  `backend/api4contactus/routes.go:16`, handled by
  `backend/api4contactus/http_create_member.go`'s `httpPostCreateMember`, which
  calls `facade4contactus.CreateMember` (`backend/facade4contactus/create_member.go`).
  This is the path that gives the new teacher their own login.
- `POST /v0/contactus/create_contact` — invoked from
  `libs/extensions/schoolus/ui/src/lib/pages/new-person/new-person-page.component.ts`'s
  `create()` (line 166-167) when `$role()` is `teacher` (`new-person/teacher`
  route, `schoolus-routing.ts:85-99`'s `createRole: SchoolRoleTeacher`). This path
  adds a teacher **record with no login** — the component's own header comment
  says so: "Staff DO become members, and that is deliberate — but they get there
  through the invite flow (`invite/:role`), not through this page." The person
  still appears on the Teachers surface (`schoolTeacherRoles` includes `teacher`,
  `school-roles.ts:29-35`) whether or not they ever sign in.

Both are registered in `sneat-co/contactus` — a product-neutral module shared by
debtus, splitus, sneatclub, communitycentrum and schoolus alike (confirmed:
`grep -rniE "seat|quota|plan" backend/checks4contactus backend/facade4contactus`
in that repo returns nothing). Neither is called by, or known to, this repo's own
backend — the schoolus-app frontend calls contactus directly for both.

#### REQ: seat-check-owned-by-schoolus

**Where the check belongs:** the schoolus backend module (this repo), not
contactus. This is not a coin flip between the two options the brief poses — it is
answered directly by a comment already in the target catalogue itself
(`sneat-co/paymentus` `.worktrees/schoolus-tiers-and-trial/backend/subscriptions/catalog.go`,
on `StaffSeats`): *"It is CATALOGUE DATA only: `/config` publishes it so a
storefront can render the tier table, and enforcement lives in the product that
owns the staff roster, not here."* Schoolus owns the staff roster. Putting a
schoolus-specific seat cap inside contactus would also violate contactus' own
product-neutrality — every other space type that calls `create_member` would
inherit a rule that means nothing to it.

There is already a platform precedent for exactly this shape of gate, in a sibling
product: `sneat-co/chatwright`'s `quota` package (`quota.go`, `http.go`) is a
**sell-at-the-limit gate** — `Service.Check(ctx, spaceID, feature, currentCount)`
resolves the space's plan via a `plans.PlanResolver` and compares `currentCount`
against `plans.PlanQuotas[plan][feature]`, returning a `*LimitError` when at or
over the cap. `sneat-go/pkg/modules/chatwright/module.go:38` wires it in the
**product's own module**: `quota.NewService(plans.NewStoreResolver(plans.NewDalgoStore(db)))`
— the same `plans.PlanStore`/`plans.PlanResolver` the checkout provisioner already
writes through for every product, schoolus included. `schoolus`'s own
`sneat-go/pkg/modules/schoolus/module.go` does **not** yet wire a `plans.PlanResolver`
at all (it registers only routes and the space-registration profile) — that
wiring is a prerequisite, not optional plumbing.

`chatwright/plans.PlanQuotas` is chatwright's own table (chatwright's numbers —
5 team members on Free, not schoolus' 1 staff member) and is not reusable as data;
schoolus needs its **own** quota table (Free: 1, Pro: 9, Business: unlimited)
mirroring the founder's numbers, gated the same way. See Open Questions for
whether that mechanism should become a shared platform package now or stay a
schoolus-local mirror for v1.

Concretely, this means a **new schoolus-owned write path** in front of both
contactus calls named above — there is no HTTP "list contacts" endpoint in
contactus to poll from outside (confirmed: no `list`/`get_contacts` route in
`contactus/backend/api4contactus/routes.go`; the app reads Firestore directly for
that, per the platform's client-reads-Firestore rule), so the count itself must be
taken from within the same Go binary. Because `sneat-go` imports both `schoolus`
and `contactus` as Go module dependencies into one process (per `sneat-go`'s own
wire-and-configure-only architecture), the natural shape is an in-process call, not
a second HTTP hop: a new `backend/api4schoolus` endpoint (mirroring
`create_class`/`enrol_student`'s existing pattern in this repo) that resolves the
space's plan, counts existing teacher-role contacts for that space, and only then
invokes contactus' `facade4contactus.CreateContact` / `.CreateMember` directly as a
Go function call. This requires contactus to export a small "count members with a
given role for a space" query it does not have today — a parallel dependency of
the same shape as Stage 3's provisioner and catalogue changes, not something this
Feature can build inside `sneat-co/schoolus` alone.

#### REQ: upgrade-prompt-not-bare-error

**Observable good result:** hitting the seat cap shows Maria an upgrade offer, not
a stack trace or a generic "something went wrong."

The refusal MUST carry enough structure for the app to render an upgrade prompt
rather than a bare error string. Rather than invent a new wire shape, this Feature
requires reusing the one the platform already has:
`sneat-co/chatwright` `quota.WriteLimitError` writes HTTP 402 (Payment Required)
with body `{code:"limit_reached", feature, used, limit, plan, upgradeUrl}`
(`quota/http.go`, `quota/quota.go`'s `LimitError.Body()`). The schoolus seat check
MUST return the same shape — `code:"limit_reached"`, `feature:"staff.seats"` (or
equivalent), `used`, `limit`, `plan`, and an `upgradeUrl` pointing at Stage 5's
plan page for that space — so the schoolus-app frontend can branch on
`code === "limit_reached"` and render an upgrade card instead of a bare failure,
the same way `memberInviteErrorMessage` already turns other contactus errors into
user-facing copy in `new-person-page.component.ts`.

### Stage 5 — an already-registered school can upgrade without re-registering

#### REQ: plan-page-for-existing-school

**Observable good result:** Maria, signed in, opens her own school's plan page
without going through `/register` again, and sees what she actually has today
(Free), not an assumed default.

A new route MUST exist under the space-scoped mount:
`space/:spaceType/:spaceID/plan`, added to `schoolusRoutes`
(`libs/extensions/schoolus/ui/src/lib/schoolus-routing.ts`) alongside `home`,
`teachers`, `students`, `parents`, `groups`, `schedule` — the same
`space/:spaceType/:spaceID` mount `schoolus-space.routes.ts` already resolves via
`SpaceComponentBaseParams`. This route MUST NOT depend on
`loadRegisteredResult()`'s `sessionStorage` read (Problem #2): it addresses a
specific, already-existing space by its `:spaceID` route param, for a signed-in
user who may have closed and reopened the browser entirely. Reading the school's
*current* plan for this page requires the Stage-3-adjacent gap from Problem #4 (no
`GET` for a space's plan) to be closed — the checkout module MUST gain a way to
read `spaceID`'s current plan, mirroring the `plans.PlanResolver` read the seat
check in Stage 4 already needs, so this page does not have to guess.

#### REQ: upgrade-entry-point-on-school-home

**Observable good result:** Maria does not have to know the URL — an "Upgrade"
link sits somewhere she will actually see it from the school's own home screen.

`SchoolusSpaceHomePageComponent`
(`libs/extensions/schoolus/ui/src/lib/pages/home/schoolus-space-home-page.component.ts`)
MUST offer an entry point to the Stage-5 plan route. Note for whoever implements
this: `schoolMenuItems`
(`libs/extensions/schoolus/ui/src/lib/school-menu-items.ts`) is rendered both as
the side menu and, below the `lg` breakpoint, as a card on this same home page —
and `school-menu-items.spec.ts`'s `'offers the five school surfaces, in order'`
test hardcodes the exact five-item array. Folding "Upgrade" into that shared array
would need that test updated deliberately (and the route-coverage test in
`schoolus-routing.spec.ts` that asserts every menu path has a matching route); a
separate button on the home page, outside `schoolMenuItems`, avoids touching a
test that exists specifically to keep the navigational side menu honest. Either is
acceptable; this Feature only requires that the entry point exists and is reachable
without leaving the school's own space.

**Downgrade / cancel epilogue:** see Open Questions — no rule for what happens to
staff already over a new, lower cap is derivable from anything cited above.

### Stage 6 — the trial is honest about where the admin actually stands

#### REQ: trial-active-immediately

**Observable good result:** Maria does not wait three days to invite her staff —
Pro's higher seat cap applies from the moment she completes checkout, trial
included.

`entitledStatuses` (`provisioner.go:81-89`) already includes `trialing` alongside
`active` and `past_due` — a purchase that is still inside its 3-day trial already
provisions the plan (`planForEntitlement`, `provisioner.go:112-121`), because
`TrialDays: 3` (target `catalog.go`) is sent as Stripe's own
`subscription_data[trial_period_days]`, and Stripe creates the subscription — in
`trialing` status — at checkout completion, not three days later. No new
provisioning behavior is required for this; it is a property of Stage 3's existing
mechanism this Feature depends on and must not accidentally special-case away.

#### REQ: trial-end-outcome-shown

**Observable good result:** when the trial converts, nothing changes on screen
(billing was already disclosed at Stage 1/2); when it fails to convert, the school
is told plainly that it is back on Free rather than discovering it the next time an
invite silently fails.

A trial that converts moves Stripe's status from `trialing` to `active` — both are
`entitledStatuses`, so the space's plan does not change and nothing on screen needs
to change either, beyond Stage 2's honest "trial" vs "active" label. A trial whose
card fails to charge eventually reaches a status outside `entitledStatuses`
(`canceled` or `unpaid`) and the next entitlement-changed webhook reverts the space
to `plans.Free` automatically (Stage 3). This Feature does not require new UI for
that reversion beyond what Stage 4's seat check already produces: the next attempt
to add staff on a now-over-Free-cap school MUST show the same upgrade prompt Stage
4 specifies, not a bare error — this is the one guaranteed moment the lapse becomes
visible, and it must not be silent.

## Acceptance Criteria

### AC: three-tier-pricing-matches-catalogue (verifies REQ:three-tier-plan-page)

**Scenario:** the plan page shows what the catalogue actually sells
**Given** `GET /v0/checkout/config?site=schoolus` returns Free (implicit, no
catalogue entry needed), `schoolus-pro`/`schoolus-pro-annual` and
`schoolus-business`/`schoolus-business-annual`
**When** the plan page renders, in the registration wizard or from Stage 5's
upgrade route
**Then** three tiers are shown — Free, Pro (up to 9 staff), Business (unlimited
staff) — each price read from `CheckoutPlanFacts`, none hand-typed in the
template, and the monthly/annual toggle works for both paid tiers.

### AC: trial-and-currency-disclosed (verifies REQ:trial-disclosed, REQ:buyer-currency-shown)

**Scenario:** the price and the trial are both told straight, in the buyer's own
currency
**Given** a visitor whose Stripe-detected location is the Eurozone
**When** they view Pro or Business, monthly or annual
**Then** the figure shown uses `plan.currency` (not a hardcoded `$`), and adjacent
copy states a 3-day free trial applies and the card is charged today, matching the
embedded Stripe Checkout page that opens next.

### AC: extra-lines-do-not-overclaim (verifies REQ:honest-extra-lines)

**Scenario:** the four founder-named extras never claim more than exists
**Given** the plan page's Pro and Business cards
**When** their copy is read against school-landing's `REQ:no-portal-claims` and
`REQ:correct-address-claim`
**Then** the subdomain and portal lines use the "coming" framing (never present
tense), priority support and "supports development" appear identically on both
paid tiers, and the priority-support line makes no claim about response time or a
dedicated channel that does not exist.

### AC: return-page-names-purchase (verifies REQ:return-page-names-the-real-plan, REQ:trial-state-disclosed-at-return)

**Scenario:** buying Pro is confirmed as Pro, trial and all
**Given** a completed embedded-checkout session for `schoolus-pro`, Stripe status
`trialing`
**When** Stripe returns the payer to `/register/return`
**Then** `session-status`'s `plan` names Pro, the page's success copy names Pro
(not a hardcoded "Business"), and the copy distinguishes a trialing subscription
from a fully active one rather than showing identical text for both.

### AC: only-live-purchases-provision (verifies REQ:provisioning-sets-schoolus-plan)

**Scenario:** a live Pro purchase sets the plan; a test-mode one does not, in
production
**Given** production configuration (`CHECKOUT_PROVISION_TEST_MODE` unset) and an
entitlement for `schoolus-pro` in `mode: test`
**When** the webhook fires `EntitlementChanged`
**Then** `mayProvision` refuses it and the space's plan is unchanged; the same
event in `mode: live` sets the space's plan to `plans.Pro` via
`plans.SetPlan`.

### AC: both-staff-add-paths-gated (verifies REQ:staff-add-endpoints-named, REQ:seat-check-owned-by-schoolus)

**Scenario:** the cap cannot be dodged by using "Add a person" instead of "Invite"
**Given** a Free-plan school already at its 1-staff cap (the owner)
**When** an admin attempts to add a second teacher via `new-person/teacher`
(`create_contact`, no login) **and**, separately, via `invite/teacher`
(`create_member`, with login)
**Then** both attempts are refused server-side by a check living in the schoolus
backend module, neither contactus endpoint is reached with a write that succeeds,
and refusing one path never leaves the other open.

### AC: seat-limit-hit-shows-upgrade (verifies REQ:upgrade-prompt-not-bare-error)

**Scenario:** hitting the cap looks like a sales moment, not a crash
**Given** a Pro-plan school at exactly 9 staff
**When** an admin attempts to add a 10th
**Then** the response is HTTP 402 with `code:"limit_reached"` and an `upgradeUrl`,
and the schoolus-app renders an upgrade prompt naming the next tier rather than a
generic error.

### AC: existing-school-can-upgrade (verifies REQ:plan-page-for-existing-school, REQ:upgrade-entry-point-on-school-home)

**Scenario:** upgrading does not require re-registering
**Given** a signed-in owner of an already-registered, Free-plan school, not in the
middle of the `/register` wizard
**When** they tap the school home's Upgrade entry point
**Then** they land on `space/:spaceType/:spaceID/plan` for that specific school,
see its actual current plan (Free), and can complete a purchase that provisions
that same `spaceID`.

### AC: trial-provisions-and-reverts-honestly (verifies REQ:trial-active-immediately, REQ:trial-end-outcome-shown)

**Scenario:** the trial grants capacity immediately and losing it is visible, not
silent
**Given** a school that bought Pro and is inside its 3-day trial (Stripe status
`trialing`)
**When** it invites its 5th teacher during the trial, and separately, its card
fails at trial end (status moves to `canceled`)
**Then** the 5th invite during the trial succeeds (Pro's cap already applies), and
after the reversion to Free, the next add attempt is refused with the same Stage-4
upgrade prompt rather than a bare error.

## Tasks

1. **Fix the plan page's currency display and extend it to three tiers** — render
   Free/Pro/Business from `/v0/checkout/config`, fix `price()`'s hardcoded `$`, add
   the trial-disclosure copy and the four extra lines with "coming" framing.
   **Verifies:** AC:three-tier-pricing-matches-catalogue,
   AC:trial-and-currency-disclosed, AC:extra-lines-do-not-overclaim.
   **Depends on:** Task 2, so `/v0/checkout/config` actually returns a Pro entry
   to render.

2. **Land the paymentus catalogue's Pro/Business/`TrialDays`/`StaffSeats` entries**
   (repo: `sneat-co/paymentus`) — commit and merge the `schoolus-tiers-and-trial`
   worktree's `catalog.go` changes.
   **Verifies:** AC:only-live-purchases-provision (catalogue half).

3. **Land the sneat-go provisioner's `schoolus-pro*` → `plans.Pro` map entries**
   (repo: `sneat-co/sneat-go`) — commit to the existing, currently-empty
   `feat/provision-schoolus-pro` branch.
   **Verifies:** AC:only-live-purchases-provision (provisioner half).

4. **Name the purchased plan on the return page** — read `status.plan` instead of
   the hardcoded "Business" string; add the trialing-vs-active distinction.
   **Verifies:** AC:return-page-names-purchase.

5. **Wire a `plans.PlanResolver` into the schoolus sneat-go module** (repo:
   `sneat-co/sneat-go`) — mirror `pkg/modules/chatwright/module.go`'s
   `plans.NewStoreResolver(plans.NewDalgoStore(db))` in
   `pkg/modules/schoolus/module.go`.
   **Verifies:** AC:both-staff-add-paths-gated, AC:seat-limit-hit-shows-upgrade,
   AC:existing-school-can-upgrade (prerequisite for all three).

6. **Add a "count staff-role members for a space" query to contactus** (repo:
   `sneat-co/contactus`) — the in-process read Task 7's check needs; contactus has
   no such query today.
   **Verifies:** AC:both-staff-add-paths-gated.

7. **Add the schoolus-owned staff-add endpoint with the seat check and the 402
   upgrade-prompt contract** — new `backend/api4schoolus` route wrapping both the
   `create_contact` and `create_member` paths named in REQ:staff-add-endpoints-named;
   `new-person-page.component.ts` and the invite chain call it instead of
   contactus directly.
   **Verifies:** AC:both-staff-add-paths-gated, AC:seat-limit-hit-shows-upgrade.
   **Depends on:** Task 5, Task 6.

8. **Add a `GET` for a space's current plan under `/v0/checkout`** (repo:
   `sneat-co/sneat-go`) — closes Problem #4, so Stage 5's plan page can show what
   a school already has instead of guessing.
   **Verifies:** AC:existing-school-can-upgrade.

9. **Add the `space/:spaceType/:spaceID/plan` route and an Upgrade entry point on
   the school home page.**
   **Verifies:** AC:existing-school-can-upgrade.
   **Depends on:** Task 8.

10. **Verify trial provisioning end-to-end** — a trialing purchase grants the
    higher seat cap immediately; a school reverted to Free after a failed trial
    charge gets Task 7's upgrade prompt on its next add attempt, not silence.
    **Verifies:** AC:trial-provisions-and-reverts-honestly.
    **Depends on:** Task 3, Task 7.

## Architecture & Dependencies

- **This repo** — `apps/schoolus-app/src/app/register/register-plan-page.component.ts`,
  `checkout.service.ts`, `register-return-page.component.ts`,
  `registration-draft.service.ts`, `app.routes.ts` (registration wizard, existing);
  `libs/extensions/schoolus/ui/src/lib/schoolus-routing.ts`,
  `school-menu-items.ts` (+ `.spec.ts`),
  `pages/home/schoolus-space-home-page.component.ts`,
  `pages/new-person/new-person-page.component.ts` (Stage 5/4 additions);
  `backend/api4schoolus/routes.go`, `facade4schoolus/`, `dal4schoolus/`
  (new Stage-4 endpoint and its plan/seat check).
- **`sneat-co/contactus`** — `backend/api4contactus/routes.go`,
  `backend/api4contactus/http_create_member.go`,
  `backend/facade4contactus/create_member.go`,
  `backend/facade4contactus/create_contact.go` — product-neutral, no plan
  awareness today, and needs a new "count members by role for a space" query for
  Stage 4's in-process check.
- **`sneat-co/sneat-go`** — `pkg/modules/checkout/provisioner.go` (entitlement →
  plan, live-purchase-only gate, existing), `pkg/modules/checkout/module.go` (no
  plan-read route yet — Problem #4), `pkg/modules/chatwright/module.go` (the
  `quota.NewService(plans.NewStoreResolver(plans.NewDalgoStore(db)))` wiring
  pattern Stage 4 should mirror), `pkg/modules/schoolus/module.go` (does not yet
  wire a `plans.PlanResolver` — prerequisite for Stage 4/5), branch
  `feat/provision-schoolus-pro` (created, empty — the `schoolus-pro*` map-entry PR
  Stage 3 depends on).
- **`sneat-co/paymentus`** — `backend/subscriptions/catalog.go` on `main` (old
  single-tier Business pricing) vs. `.worktrees/schoolus-tiers-and-trial/backend/subscriptions/catalog.go`
  (target Free/Pro/Business shape with `TrialDays`/`StaffSeats` — uncommitted
  parallel PR Stage 1/3 depend on).
- **`sneat-co/chatwright`** — `plans/plan.go`, `plans/store.go`,
  `plans/resolver.go` (the shared, product-neutral `Plan`/`PlanStore`/
  `PlanResolver` every product's provisioning already goes through), `quota/quota.go`,
  `quota/http.go` (the sell-at-the-limit `LimitError`/402 wire contract Stage 4
  reuses — chatwright's own `PlanQuotas` numbers are not reusable data, only the
  pattern is).
- **Depends on** — [staff-invites](../staff-invites/README.md) (the
  `invite/teacher` chain Stage 4 gates), the read side of
  [school-people](../school-people/README.md) (`schoolTeacherRoles`, the roster
  Stage 4 counts against).
- **Depended on by** — [school-landing](../school-landing/README.md)'s
  `REQ:pricing-claim-stays-true`, which now points here as the pricing source of
  truth instead of stating figures itself.

## Not Doing

- **Building the subdomain or the parent/student portals.** Both stay "coming" —
  this Feature only governs how the plan page talks about them, per
  school-landing's existing REQs.
- **A support-ticketing system.** "Priority support" is plan-page copy in this
  Feature; no queue, SLA or channel is specified or implied.
- **Self-serve downgrade or cancellation UI.** Stripe's own customer-portal or
  dashboard-side cancellation is out of scope; this Feature covers buying and
  upgrading, not managing an existing paid subscription's lifecycle beyond what
  the webhook already reacts to.
- **Dunning emails, trial-ending reminders, or any email at all.** Stripe's own
  emails (if configured) are the only messaging in scope.
- **Removing or archiving staff who end up over a lowered cap.** See Open
  Questions — no rule is specified because none is derivable yet.
- **A generic, product-agnostic quota package.** Stage 4 mirrors chatwright's
  `quota` pattern; whether that pattern becomes a shared platform package is
  named as an Open Question, not decided here.
- **Currencies beyond USD/EUR**, or per-country pricing beyond Stripe's own
  localisation of the same numeral.

## Open Questions

- **What happens to staff already over a new, lower cap?** A Business school with
  15 teachers that cancels (→ Free, cap 1) or downgrades to Pro (cap 9) ends up
  with more staff than its plan admits. `planForEntitlement` reverts the plan
  field alone (`provisioner.go`) — it does not touch any contact. Nothing cited in
  this Feature says whether existing staff over the cap are grandfathered
  (read-only cap: blocks new adds, keeps the existing roster), forcibly trimmed
  (and by what rule — most recently added first?), or something else. Stage 4's
  upgrade prompt covers the moment this becomes *visible* (the next add attempt);
  it does not answer what the school sees about the staff it already has.
- **Does the sell-at-the-limit gate become a shared platform package, or does
  schoolus duplicate `chatwright/quota`'s pattern locally for v1?** The wire
  contract (402, `limit_reached`, `feature/used/limit/plan/upgradeUrl`) is worth
  reusing verbatim; the Go package it lives in today is named and scoped as
  chatwright's own. Reimplementing the same ~80 lines a second time inside
  schoolus is the path of least resistance for v1 but sits awkwardly next to the
  platform's own "reuse via stable facades" rule — this is a call for whoever owns
  both repos' roadmaps, not one this spec can make.
- **Does the staff-seat cap count a person added via `new-person/teacher` (record
  only, no login) the same as one added via `invite/teacher` (a real member)?**
  This Feature's REQs above assume yes — both show up on the Teachers surface, and
  counting only invited members would let anyone bypass the cap by using "Add a
  person" instead of "Invite". That reading is not, however, anything the founder
  was asked about directly; "single staff member" is being read as roster
  headcount rather than login-seat count. Flagging this explicitly for
  confirmation rather than letting the assumption ride silently into
  implementation.
- **Is a real per-school subdomain still planned?** Carried over unresolved from
  [school-landing](../school-landing/README.md)'s own Open Question — this
  Feature's plan-page copy is unblocked either way (state "coming" until it is
  real), but the same two live specs asserting `<school>.school-portal.app` apply
  to this Feature's own "four extra lines" too.

---
*This document follows the https://specscore.org/feature-specification*

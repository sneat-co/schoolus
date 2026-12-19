---
format: https://specscore.org/plan-specification
status: Draft
---
# Plan: Registration wizard UX v2

**Status:** Draft
**Source:** none
**Date:** 2026-09-10
**Owner:** alex
**Supersedes:** —

## Summary

Rework the five-screen registration wizard at `apps/schoolus-app/src/app/register/` so a
visitor can tell, at every screen, what they have entered, what is about to be created, and
what they will be charged. The flow already works end to end — the founder walked it on
2026-09-10 with a real Google sign-in and a Stripe test card — so this plan changes screen
composition and copy, not the registration or checkout mechanism.

### Motivation — the founder's feedback, verbatim

> 1 - country selection should be separate step. I see the appeal to use country as button
> for next step but it's confusing

> 2 - On sign in page same school names are repeated twice (top card with EDIT DETAILS and
> Schools you already manage Open one instead of registering it again - why we need list if
> we just created the school?)  - it's very confusing. And below it say create school - if I
> have new school details and existign schools list I have no idea what happens next,
> especially if school names are similar. I appreciate idea to show existing schools so user
> does not create duplicates - but maybe show it as warning at side?

> 3 - on /register/plan - it's very confusing "Continue with Free" is outside of free card.
> Should be in the card. And cards should show what they include and how they different. For
> exampme Business: everything in Free + {list}. The pricing details should be below
> monthly/yearly tabs. The plan details above tabs probably. Frankly you need to make and
> effort to make this page/screen much-much better. Think UX and converting users to sale.

Two further defects were observed on the same walk by the primary agent (these are an
agent's observations, not founder rulings):

- The plan page rendered `$15` / `$99` while embedded Stripe Checkout charged **€15.00** to
  an Irish buyer.
- The return page said "your receipt is on its way by email" unconditionally, including for
  sessions that carry no customer email.

### The journey

The user story, in the visitor's own sentences, with the observable good result of each
stage:

1. **"I type my school's name."** Name and public web address, one Continue button. *Good
   result:* both values are in the sessionStorage draft under a `requestID` that is minted
   once and never changes; the next screen is the country step.
2. **"I say where it is."** The searchable country selector alone on its own screen, with
   Continue and Back. *Good result:* the country is in the draft; Back returns to step 1
   with the name and address still filled in.
3. **"I sign in and see exactly what I am about to create."** The draft is summarised
   **once**. *Good result:* the visitor never sees the same school name presented as two
   different things; if the account already manages schools, that fact reads as a caution
   beside the flow, not as a competing call to action.
4. **"I press the button that names my school."** *Good result:* the school exists and the
   plan step is on screen.
5. **"I choose a plan and know what it costs."** *Good result:* each plan's own button is
   inside its own card; the price on screen carries the currency the checkout will use, or
   states plainly that the checkout may present another one.
6. **"I pay, or I don't, and either way I get to my school."** *Good result:* the return
   screen claims a receipt only when the session carries the email it would be sent to.

Steps 1, 2 and 3 are null-action for the product: nothing is created and nobody is charged
until step 4.

## Approach

Composition first, then copy, then the honest-price work, because each later task depends on
the route shape the earlier one establishes.

The country step is extracted before the sign-in screen is reworked, because the sign-in
summary renders the country and must render the one the new step wrote. The plan screen is
independent of both and could be built in parallel, but its currency work depends on
knowing that the draft (which carries `countryID`) is still readable at `/register/plan` —
which it is, since `clearRegistrationDraft()` runs only on the welcome screen.

**The honesty constraint governs the plan screen.** A grep of `apps/`, `libs/` and
`backend/` finds no code path anywhere in this repository that gates behaviour on the
selected plan, and `landings/src/` publishes no plan comparison — the school-landing Feature
explicitly declines to ("Not Doing: Publishing prices on the landing"). The paymentus
catalogue (`GET /v0/checkout/config?site=schoolus`) returns only `id`, `label`, `amount`,
`currency`, `interval` and `perSeat`. Therefore the Business card ships with **no invented
feature differentiators**: it states what is true and defers the differentiator list to a
founder decision recorded under Open Questions.

## Tasks

### Task 1: Split the country selector onto its own step

**Id:** task-1
**Depends-On:** —
**Status:** planning

Remove `sneat-country-input` from the start screen and add `/register/country` between
start and sign-in, carrying the selector, a Continue button, and a Back button that returns
to `/register/start` with the draft intact. A deep link with no draft redirects to the start
screen. The draft is written on both Continue and Back so the chosen country survives moving
backwards and forwards.

### Task 2: One summary, and existing schools as a caution rather than a rival

**Id:** task-2
**Depends-On:** 1
**Status:** planning

The sign-in screen summarises the draft exactly once (name, public address, country) and
never renders a school name twice as two different things. Schools the account already
manages become a compact warning-styled aside — a side panel at ≥900px, a collapsible note
under the summary below that — whose copy states in plain words what opening one does and
what the button below still creates. An existing school whose title matches the draft title
is called out as a probable duplicate rather than listed as an unrelated school, and the
create button then reads "Create <name> anyway".

### Task 3: Rebuild the plan screen around two self-contained cards

**Id:** task-3
**Depends-On:** —
**Status:** planning

Each plan card contains its own call to action: "Continue with Free" moves inside the Free
card, "Continue with Business" inside the Business card. Within the Business card the order
is plan details, then the Monthly/Annual segment, then the price and billing period — the
order the founder asked for. The annual saving is computed from the catalogue amounts
(`monthly.amount × 12 − annual.amount`) rather than asserted. Free lists what it includes,
mirroring the live capability claims on `landings/src/pages/index.astro`, which is the single
source of truth for that list.

### Task 4: Say what the visitor will actually be charged

**Id:** task-4
**Depends-On:** 3
**Status:** planning

Render the price from the catalogue's own `currency` field through `Intl.NumberFormat`
instead of a hardcoded `$`, and state the billing currency in words beneath it. Because the
catalogue publishes USD only while Stripe presented EUR to an Irish buyer, the screen also
warns any visitor whose draft country is outside the United States that the checkout may
show and charge a local-currency equivalent, and to confirm the amount before paying. No EUR
figure is displayed, because no authoritative source for one exists client-side.

### Task 5: Claim a receipt only when there is one

**Id:** task-5
**Depends-On:** —
**Status:** planning

The return screen reads `customerEmail` off the verified session status and names that
address when it is present. When it is absent the copy stays neutral and claims no receipt.

### Task 6: Tests

**Id:** task-6
**Depends-On:** 1, 2, 3, 4, 5
**Status:** planning

Extend `registration-wizard.spec.ts` to cover the country step's draft round-trip and back
navigation, the sign-in aside (rendered only when the account manages schools, never
duplicating the draft school, duplicate-title detection), and the plan screen (each button
inside its own card, currency formatting from the catalogue, annual saving arithmetic,
Business listing no unsourced differentiators). Add a Playwright spec walking start →
country → sign-in that asserts the draft summary appears exactly once, following the
unauthenticated pattern already used by `smoke.spec.ts`.

## Open Questions

- **What, if anything, does Business actually include that Free does not?** No authoritative
  source exists today: no plan gating in `apps/`, `libs/` or `backend/`; no comparison in
  `landings/src/`; nothing in `spec/`; and the paymentus catalogue carries only pricing
  facts. The Business card therefore ships stating that the plans differ only in price. The
  candidate differentiators proposed to the founder — none of them implemented, none of them
  written to this repository — are: a cap on the Free roster size, family sign-in when it
  ships, attendance registers, multi-school management under one account, data export, and
  support response times. **A founder decision is needed on which of these become real
  before the Business card can sell anything.** Whichever are chosen must be written to an
  authoritative source (this spec tree or the landing) and gated in code before the card
  claims them.
- **Should the catalogue publish per-country presentment currency?** The plan screen can only
  warn about local-currency conversion, not state it, while
  `GET /v0/checkout/config?site=schoolus` returns a single USD amount per plan and accepts no
  country or currency parameter. Exposing the presentment currency (or the Stripe Price's
  `currency_options`) would let the screen state the exact figure. That work is in the
  paymentus backend, outside this repository.

---
*This document follows the https://specscore.org/plan-specification*

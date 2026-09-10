/**
 * What the plan step is allowed to say each plan includes.
 *
 * Every line here has a named source. Nothing on the plan step may claim a
 * capability that is not in this file, and nothing goes in this file that is
 * not already asserted somewhere authoritative — a plan card is a sales
 * surface, and an invented bullet on one is a promise the product has to keep.
 */

/**
 * What a registered school can do today — and therefore what Free includes,
 * because Free is simply what every registered school already is.
 *
 * SOURCE: `landings/src/pages/index.astro`, which is the single source of
 * truth for School Portal's live capability claims. Specifically its two
 * `status="live"` ServiceCards ("Teachers, students & parents" and "Weekly
 * lesson schedule") and its third how-it-works step ("Group them into
 * ensembles and levels"). The fourth line is the landing's own privacy/
 * ownership claim, repeated in its final call to action ("Free to start, set
 * up in minutes, and you always own your data") and in its `why` tiles.
 *
 * COPIED, NOT IMPORTED: the landing is an Astro site built and deployed
 * separately (`.github/workflows/deploy-landings.yml`) from this Angular app,
 * so no build-time path exists between them. If the landing's live claims
 * change, change these with them — and note that
 * `spec/features/schoolus/school-landing/README.md` forbids the reverse
 * direction: prices are not to be published on the landing ("Not Doing:
 * Publishing prices on the landing — the plan step already sells from the
 * catalogue"), so the plan step owns price and the landing owns capability.
 *
 * Deliberately NOT included: attendance registers and parent/student sign-in.
 * The landing marks both as not yet shipped ("Attendance registers come later
 * — we are not claiming them yet"; "Coming soon" on family sign-in).
 */
export const FREE_INCLUDES: readonly string[] = [
  'Teachers, students & parents — three rosters over one set of records, and your teachers get their own sign-in',
  'Groups — name the ensembles and levels your school actually teaches, and see who is in each',
  'Weekly lesson schedule — your week by day, showing each lesson and who is in it',
  'Mobile-first, privacy-first, and you always own your data',
];

/**
 * What Business adds on top of Free.
 *
 * EMPTY, and deliberately so. As of 2026-09-10 there is no authoritative
 * source anywhere for a single Free-vs-Business difference:
 *
 *  - **No code gates on plan.** `entitlement|isPaid|isBusiness|planID|
 *    subscription` matches nothing in `apps/`, `libs/` or `backend/` outside
 *    `checkout.service.ts` and the plan page itself.
 *  - **The landing publishes no comparison.** `landings/src/` says only "Free
 *    to start", and the school-landing Feature explicitly declines to carry
 *    pricing at all.
 *  - **The spec tree has none.** No Feature or decision under `spec/` names a
 *    paid tier's contents.
 *  - **The catalogue carries pricing only.** `GET /v0/checkout/config?site=
 *    schoolus` returns `id`, `label`, `amount`, `currency`, `interval` and
 *    `perSeat` — facts about what a plan COSTS, not about what it DOES.
 *
 * So the Business card states that the plans differ only in price, which is
 * true and checkable, instead of listing benefits nobody has agreed to build.
 * The differentiator list is a founder decision, recorded under Open Questions
 * in `spec/plans/register-wizard-ux-v2.md`.
 *
 * This is the seam for that decision: once a differentiator is real — written
 * to an authoritative source AND gated in code — add its line here and the
 * Business card renders it, with no other change to the page.
 */
export const BUSINESS_ADDS: readonly string[] = [];

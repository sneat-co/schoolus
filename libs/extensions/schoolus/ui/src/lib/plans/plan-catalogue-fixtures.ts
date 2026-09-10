import { CheckoutConfig } from './checkout.service';

/**
 * The two shapes `GET /v0/checkout/config?site=schoolus` really answers in,
 * as fixtures — used by both the tier-arithmetic spec and the card spec so the
 * page is proved against each of them, not against an invented middle.
 *
 * NOT a test file itself (no `.spec.` in the name): it is shared data, and
 * ng-packagr would refuse to build a library whose source imported a spec.
 */

/**
 * BEFORE the three-tier catalogue deploys: one paid tier, no trial, no seat
 * model, no per-currency amounts. Verified against the live endpoint on
 * 2026-09-10.
 *
 * The page must render exactly Free + Business against this, claiming no seat
 * count and no trial — both are facts this shape does not carry.
 */
export const CATALOGUE_ONE_TIER: CheckoutConfig = {
  publishableKey: 'pk_test_x',
  site: 'schoolus',
  mode: 'test',
  plans: [
    { id: 'schoolus-business', label: 'Business', amount: 1500, currency: 'usd', interval: 'month' },
    {
      id: 'schoolus-business-annual',
      label: 'Business (annual)',
      amount: 9900,
      currency: 'usd',
      interval: 'year',
    },
  ],
};

/**
 * AFTER it deploys (paymentus' three-tier catalogue + sneat-go #1116): two
 * paid tiers in catalogue order, each with a 3-day trial, a seat cap (0 =
 * unlimited) and the same numeral in every presentment currency.
 *
 * Pro at 2000/20000 and Business at 9900/99000 are both exactly ten months to
 * the year — the founder's "2 months free with yearly subscription on any
 * plan", which the page must derive rather than assert.
 */
export const CATALOGUE_THREE_TIERS: CheckoutConfig = {
  publishableKey: 'pk_test_x',
  site: 'schoolus',
  mode: 'test',
  plans: [
    {
      id: 'schoolus-pro',
      label: 'Pro',
      amount: 2000,
      currency: 'usd',
      interval: 'month',
      trialDays: 3,
      staffSeats: 9,
      amounts: { usd: 2000, eur: 2000, gbp: 2000 },
    },
    {
      id: 'schoolus-pro-annual',
      label: 'Pro (annual)',
      amount: 20000,
      currency: 'usd',
      interval: 'year',
      trialDays: 3,
      staffSeats: 9,
      amounts: { usd: 20000, eur: 20000, gbp: 20000 },
    },
    {
      id: 'schoolus-business',
      label: 'Business',
      amount: 9900,
      currency: 'usd',
      interval: 'month',
      trialDays: 3,
      staffSeats: 0,
      amounts: { usd: 9900, eur: 9900, gbp: 9900 },
    },
    {
      id: 'schoolus-business-annual',
      label: 'Business (annual)',
      amount: 99000,
      currency: 'usd',
      interval: 'year',
      trialDays: 3,
      staffSeats: 0,
      amounts: { usd: 99000, eur: 99000, gbp: 99000 },
    },
  ],
};

// This library's specs never bootstrap Angular anywhere else, so nothing else
// registers the JIT compiler. Must be the FIRST import — see the same note in
// schoolus-routing.spec.ts.
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { CheckoutConfig, CheckoutService } from './checkout.service';
import { FREE_INCLUDES, PAID_ADDS, PAID_COMING } from './plan-features';
import {
  CATALOGUE_ONE_TIER,
  CATALOGUE_THREE_TIERS,
} from './plan-catalogue-fixtures';
import { formatMoney } from './plan-tiers';
import { SchoolPlanPickerComponent } from './school-plan-picker.component';

interface ISessionCall {
  readonly plan: string;
  readonly spaceID: string;
}

async function setupPicker(options?: {
  config?: CheckoutConfig;
  configFails?: boolean;
  countryID?: string;
  freeIsCurrentPlan?: boolean;
}) {
  const sessionCalls: ISessionCall[] = [];
  const checkout = {
    fetchConfig: () =>
      options?.configFails
        ? Promise.reject(new Error('not sellable'))
        : Promise.resolve(options?.config ?? CATALOGUE_THREE_TIERS),
    createSession: (plan: string, spaceID: string) => {
      sessionCalls.push({ plan, spaceID });
      // Rejecting keeps Stripe's own script out of the test — the assertion
      // here is about WHICH plan id the page asks to be billed for.
      return Promise.reject(new Error('Stripe is not loaded in tests'));
    },
    sessionStatus: () => Promise.resolve({ status: 'complete', mode: 'test' }),
  };

  TestBed.configureTestingModule({
    imports: [SchoolPlanPickerComponent],
    providers: [{ provide: CheckoutService, useValue: checkout }],
  });
  const fixture = TestBed.createComponent(SchoolPlanPickerComponent);
  fixture.componentRef.setInput('spaceID', 'sp1');
  fixture.componentRef.setInput('countryID', options?.countryID ?? 'IE');
  fixture.componentRef.setInput(
    'freeIsCurrentPlan',
    options?.freeIsCurrentPlan ?? false,
  );
  fixture.detectChanges();
  // The catalogue arrives on a promise. A macrotask turn drains the whole
  // then/catch chain — whenStable alone lands between its links.
  await new Promise((resolve) => setTimeout(resolve, 0));
  await fixture.whenStable();
  fixture.detectChanges();

  const component = fixture.componentInstance as unknown as {
    $interval: { (): 'month' | 'year'; set(v: 'month' | 'year'): void };
  };
  const setInterval = (value: 'month' | 'year') => {
    component.$interval.set(value);
    fixture.detectChanges();
  };
  return {
    fixture,
    host: fixture.nativeElement as HTMLElement,
    component,
    setInterval,
    sessionCalls,
  };
}

const cards = (host: HTMLElement) =>
  Array.from(host.querySelectorAll('ion-card.plan'));

const titles = (host: HTMLElement) =>
  cards(host).map((c) => (c.querySelector('ion-card-title')?.textContent ?? '').trim());

const cardText = (host: HTMLElement, selector: string) =>
  (host.querySelector(selector) as HTMLElement).textContent ?? '';

// ---------------------------------------------------------------------------
// The catalogue as it answers TODAY: one paid tier, no seats, no trial.
//
// The page must be exactly as honest against this shape as against the
// three-tier one — a storefront that has not deployed the new catalogue yet
// must not have seat counts or trials invented for it.
// ---------------------------------------------------------------------------
describe('SchoolPlanPickerComponent against a one-paid-tier catalogue', () => {
  it('renders Free and Business, and nothing else', async () => {
    const { host } = await setupPicker({ config: CATALOGUE_ONE_TIER });
    expect(titles(host)).toEqual(['Free', 'Business']);
    expect(host.querySelector('.pro')).toBeNull();
  });

  it('claims no seat count, because the catalogue publishes none', async () => {
    const { host } = await setupPicker({ config: CATALOGUE_ONE_TIER });
    expect(host.textContent).not.toContain('staff member');
    expect(host.querySelector('.seats')).toBeNull();
  });

  it('offers no free trial, because the catalogue publishes none', async () => {
    const { host } = await setupPicker({ config: CATALOGUE_ONE_TIER });
    expect(host.querySelector('.trial')).toBeNull();
    expect(host.textContent).not.toContain('free trial');
  });

  it('prices in the catalogue’s own currency when it publishes no per-currency amounts', async () => {
    // An Irish school, and still USD: this shape carries a single USD amount,
    // and converting it here would be inventing a figure.
    const { host } = await setupPicker({ config: CATALOGUE_ONE_TIER, countryID: 'IE' });
    expect(cardText(host, '.business .price')).toContain(formatMoney(1500, 'usd'));
    expect(cardText(host, '.business .billing')).toContain('Billed monthly in USD');
    expect(cardText(host, '.fx')).toContain('Prices shown in USD');
  });

  it('shows the yearly saving as a real number, claiming no whole months free', async () => {
    const { host, setInterval } = await setupPicker({ config: CATALOGUE_ONE_TIER });
    setInterval('year');
    expect(cardText(host, '.business .price')).toContain(formatMoney(9900, 'usd'));
    expect(cardText(host, '.business .billing')).toContain('Billed yearly in USD');
    const saving = cardText(host, '.business .saving');
    expect(saving).toContain(formatMoney(8100, 'usd'));
    expect(saving).toContain('45%');
    expect(saving).not.toContain('months free');
  });
});

// ---------------------------------------------------------------------------
// The catalogue after paymentus' three-tier entries deploy.
// ---------------------------------------------------------------------------
describe('SchoolPlanPickerComponent against the three-tier catalogue', () => {
  it('renders Free, Pro and Business in catalogue order', async () => {
    expect(titles((await setupPicker()).host)).toEqual(['Free', 'Pro', 'Business']);
  });

  it('states each tier’s staff cap — the one difference between them', async () => {
    const { host } = await setupPicker();
    expect(cardText(host, '.free')).toContain('1 staff member');
    expect(cardText(host, '.pro')).toContain('Up to 9 staff members');
    expect(cardText(host, '.business')).toContain('Unlimited staff members');
  });

  it('discloses the trial and that the card is collected today', async () => {
    const { host } = await setupPicker();
    for (const tier of ['.pro', '.business']) {
      const trial = cardText(host, `${tier} .trial`);
      expect(trial, tier).toContain('3-day free trial');
      expect(trial, tier).toContain('collects your card today');
    }
  });

  it('gives both paid tiers the SAME extra lines — they differ only in staff', async () => {
    // Founder, 2026-09-10: "Pro and busess [sic] differ only in number of
    // staff for now". REQ:honest-extra-lines forbids splitting these.
    const { host } = await setupPicker();
    const linesOf = (selector: string) =>
      Array.from(
        (host.querySelector(selector) as HTMLElement).querySelectorAll('ul.includes li'),
      ).map((li) => (li.textContent ?? '').trim());
    expect(linesOf('.pro')).toEqual(['Up to 9 staff members', ...PAID_ADDS]);
    expect(linesOf('.business')).toEqual(['Unlimited staff members', ...PAID_ADDS]);
    // …and neither promises a response time or a channel that does not exist.
    expect(host.textContent).not.toContain('24 hours');
    expect(host.textContent).not.toContain('dedicated');
  });

  it('keeps the not-yet-built extras in their own "coming" group', async () => {
    // school-landing#REQ:no-portal-claims / #REQ:correct-address-claim: the
    // subdomain and the portals may be named, never as available today.
    const { host } = await setupPicker();
    for (const tier of ['.pro', '.business']) {
      const card = host.querySelector(tier) as HTMLElement;
      const coming = card.querySelector('.coming') as HTMLElement;
      expect(coming, tier).not.toBeNull();
      expect(coming.textContent, tier).toContain('Coming later');
      const comingLines = Array.from(coming.querySelectorAll('li')).map((li) =>
        (li.textContent ?? '').trim(),
      );
      expect(comingLines, tier).toEqual([...PAID_COMING]);
      // And NOT inside the included list.
      const included = Array.from(card.querySelectorAll('ul.includes li')).map((li) =>
        (li.textContent ?? '').trim(),
      );
      for (const line of PAID_COMING) {
        expect(included, tier).not.toContain(line);
      }
    }
  });

  it('says two months free where the annual price is exactly ten months', async () => {
    const { host, setInterval } = await setupPicker();
    setInterval('year');
    for (const tier of ['.pro', '.business']) {
      const saving = cardText(host, `${tier} .saving`);
      expect(saving, tier).toContain('2 months free');
    }
    // And the saving is a real number, not only a slogan.
    expect(cardText(host, '.pro .saving')).toContain(formatMoney(4000, 'eur'));
    expect(cardText(host, '.business .saving')).toContain(formatMoney(19800, 'eur'));
  });

  it('lists what Free includes, from the landing’s live claims', async () => {
    const { host } = await setupPicker();
    const free = cardText(host, '.free');
    for (const line of FREE_INCLUDES) {
      expect(free).toContain(line);
    }
  });

  it('puts each plan’s own button inside its own card', async () => {
    // Founder, 2026-09-10: "'Continue with Free' is outside of free card.
    // Should be in the card."
    const { host } = await setupPicker();
    expect(cardText(host, '.free')).toContain('Continue with Free');
    expect(cardText(host, '.pro')).toContain('Start Pro');
    expect(cardText(host, '.business')).toContain('Start Business');

    const freeButtons = Array.from(host.querySelectorAll('ion-button')).filter((b) =>
      (b.textContent ?? '').includes('Continue with Free'),
    );
    expect(freeButtons).toHaveLength(1);
    expect((host.querySelector('.free') as HTMLElement).contains(freeButtons[0])).toBe(
      true,
    );
  });

  it('orders each paid card details → tabs → price', async () => {
    // Founder, 2026-09-10: "The pricing details should be below monthly/yearly
    // tabs. The plan details above tabs probably."
    const { host } = await setupPicker();
    for (const tier of ['.pro', '.business']) {
      const card = host.querySelector(tier) as HTMLElement;
      const marks = Array.from(
        card.querySelectorAll('.everything, ion-segment, .price'),
      ).map((el) => (el.tagName === 'ION-SEGMENT' ? 'tabs' : el.className));
      expect(marks, tier).toEqual(['everything', 'tabs', 'price']);
    }
  });
});

// ---------------------------------------------------------------------------
// The buyer's own currency.
// ---------------------------------------------------------------------------
describe('SchoolPlanPickerComponent currency', () => {
  it('quotes a euro-region school in euro', async () => {
    const { host } = await setupPicker({ countryID: 'IE' });
    expect(cardText(host, '.pro .price')).toContain(formatMoney(2000, 'eur'));
    expect(cardText(host, '.pro .billing')).toContain('Billed monthly in EUR');
    expect(cardText(host, '.fx')).toContain('Prices shown in EUR');
    expect(cardText(host, '.fx')).toContain(
      "Stripe charges the same amount in your card's currency where supported",
    );
  });

  it('quotes a British school in pounds', async () => {
    const { host } = await setupPicker({ countryID: 'GB' });
    expect(cardText(host, '.pro .price')).toContain(formatMoney(2000, 'gbp'));
    expect(cardText(host, '.pro .billing')).toContain('Billed monthly in GBP');
  });

  it('quotes everyone else in dollars', async () => {
    const { host } = await setupPicker({ countryID: 'US' });
    expect(cardText(host, '.pro .price')).toContain(formatMoney(2000, 'usd'));
    expect(cardText(host, '.pro .billing')).toContain('Billed monthly in USD');
    expect(cardText(host, '.free .price')).toContain(formatMoney(0, 'usd'));
  });
});

// ---------------------------------------------------------------------------
// What the buy button actually asks to be billed for.
// ---------------------------------------------------------------------------
describe('SchoolPlanPickerComponent checkout', () => {
  it('asks for the tier the buyer pressed, at the interval they chose', async () => {
    const { host, sessionCalls, setInterval } = await setupPicker();
    const buy = (tier: string) =>
      (
        Array.from(
          (host.querySelector(tier) as HTMLElement).querySelectorAll('ion-button'),
        ).at(-1) as HTMLElement
      ).click();

    buy('.pro');
    expect(sessionCalls).toEqual([{ plan: 'schoolus-pro', spaceID: 'sp1' }]);
  });

  it('asks for the annual plan of that same tier when Annual is selected', async () => {
    const { host, sessionCalls, setInterval } = await setupPicker();
    setInterval('year');
    (
      Array.from(
        (host.querySelector('.business') as HTMLElement).querySelectorAll('ion-button'),
      ).at(-1) as HTMLElement
    ).click();
    expect(sessionCalls).toEqual([
      { plan: 'schoolus-business-annual', spaceID: 'sp1' },
    ]);
  });

  it('reports a failed checkout in the card the buyer pressed', async () => {
    const { host, fixture } = await setupPicker();
    (
      Array.from(
        (host.querySelector('.pro') as HTMLElement).querySelectorAll('ion-button'),
      ).at(-1) as HTMLElement
    ).click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    expect(cardText(host, '.pro .error')).toContain('Stripe is not loaded in tests');
    expect(host.querySelector('.business .error')).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// The two contexts this one component serves.
// ---------------------------------------------------------------------------
describe('SchoolPlanPickerComponent context', () => {
  it('captions Free as the current plan where the host knows it is', async () => {
    // True in the registration wizard: the school was created seconds ago.
    const { host } = await setupPicker({ freeIsCurrentPlan: true });
    expect(cardText(host, '.free')).toContain('Your current plan');
  });

  it('makes no current-plan claim where the host cannot know it', async () => {
    // An existing school's plan is not readable by this app — there is no GET
    // for a space's plan (school-plans-and-billing Problem #4) — so the
    // caption is absent rather than guessed at "Free".
    const { host } = await setupPicker({ freeIsCurrentPlan: false });
    expect(cardText(host, '.free')).not.toContain('Your current plan');
  });

  it('lets the host decide where Continue with Free goes', async () => {
    const { host, fixture } = await setupPicker();
    let chosen = 0;
    fixture.componentInstance.freeChosen.subscribe(() => (chosen += 1));
    (
      (host.querySelector('.free') as HTMLElement).querySelector(
        'ion-button',
      ) as HTMLElement
    ).click();
    expect(chosen).toBe(1);
  });

  it('renders Free alone, with no dead buy button, when nothing is sellable', async () => {
    const { host } = await setupPicker({ configFails: true });
    expect(host.querySelector('.free')).not.toBeNull();
    expect(host.querySelector('.paid')).toBeNull();
    expect(host.textContent).toContain('Continue with Free');
    expect(host.textContent).not.toContain('Start ');
    expect(host.textContent).toContain('Paid plans are being set up');
    // No currency footnote either: there is no price on screen to footnote.
    expect(host.querySelector('.fx')).toBeNull();
  });
});

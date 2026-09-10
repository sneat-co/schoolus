import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { SneatApiService } from '@sneat/api';
import { SneatAuthStateService } from '@sneat/auth-core';
import { ErrorLogger } from '@sneat/core';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { CheckoutConfig, CheckoutService } from './checkout.service';
import { BUSINESS_ADDS, FREE_INCLUDES } from './plan-features';
import { RegisterCountryPageComponent } from './register-country-page.component';
import {
  annualSavingOf,
  formatMoney,
  RegisterPlanPageComponent,
} from './register-plan-page.component';
import { RegisterStartPageComponent } from './register-start-page.component';
import { RegisterSignInPageComponent } from './register-sign-in-page.component';
import {
  clearRegistrationDraft,
  loadRegistrationDraft,
  saveRegisteredResult,
  saveRegistrationDraft,
} from './registration-draft.service';

interface IPostCall {
  readonly endpoint: string;
  readonly body: Record<string, unknown>;
}

// The shared country input (via @sneat/ui) injects the ErrorLogger token.
const errorLoggerProvider = {
  provide: ErrorLogger,
  useValue: { logError: (e: unknown) => e, logErrorHandler: () => (e: unknown) => e },
};

const wizardRoutes = [
  { path: 'register/start', children: [] },
  { path: 'register/country', children: [] },
  { path: 'register/sign-in', children: [] },
  { path: 'register/plan', children: [] },
  { path: 'register/welcome', children: [] },
  { path: 'space/:spaceType/:spaceID', children: [] },
  { path: '**', children: [] },
];

const DRAFT_TITLE = "St Mary's National School";

function seedDraft(countryID = 'IE') {
  saveRegistrationDraft({
    title: DRAFT_TITLE,
    slug: 'st-marys-national-school',
    countryID,
    requestID: 'schoolus-school-11111111-2222-3333-4444-555555555555',
  });
}

describe('RegisterStartPageComponent', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [RegisterStartPageComponent],
      providers: [provideRouter(wizardRoutes), errorLoggerProvider],
    });
  });

  it('is reachable without signing in and saves a draft with a stable requestID', () => {
    const fixture = TestBed.createComponent(RegisterStartPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance as unknown as {
      title: string;
      slug: string;
      continueToCountry(): void;
    };
    component.title = DRAFT_TITLE;
    component.slug = 'st-marys-national-school';
    component.continueToCountry();

    const draft = loadRegistrationDraft();
    expect(draft?.title).toBe(DRAFT_TITLE);
    expect(draft?.requestID).toMatch(/^schoolus-school-/);

    // Coming back to edit must keep the SAME requestID: it is what makes a
    // retry replay instead of registering a second school.
    const again = TestBed.createComponent(RegisterStartPageComponent);
    (again.componentInstance as unknown as { continueToCountry(): void; title: string }).title = 'Renamed';
    (again.componentInstance as unknown as { continueToCountry(): void }).continueToCountry();
    expect(loadRegistrationDraft()?.requestID).toBe(draft?.requestID);
  });

  it('sends the visitor to the country step, which is no longer on this screen', () => {
    const fixture = TestBed.createComponent(RegisterStartPageComponent);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate');

    // Founder, 2026-09-10: "country selection should be separate step".
    expect((fixture.nativeElement as HTMLElement).querySelector('sneat-country-input')).toBeNull();

    const component = fixture.componentInstance as unknown as {
      title: string;
      continueToCountry(): void;
    };
    component.title = DRAFT_TITLE;
    component.continueToCountry();
    expect(navigate).toHaveBeenCalledWith(['/register/country']);
  });

  it('carries an already-chosen country through an edit of the school name', () => {
    // Step 1 no longer renders the country, so it must not blank it either:
    // coming back to fix a typo would otherwise silently discard step 2.
    seedDraft('IE');
    const fixture = TestBed.createComponent(RegisterStartPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance as unknown as {
      title: string;
      continueToCountry(): void;
    };
    component.title = 'St Mary’s National School, Cork';
    component.continueToCountry();

    const draft = loadRegistrationDraft();
    expect(draft?.countryID).toBe('IE');
    expect(draft?.title).toBe('St Mary’s National School, Cork');
  });

  it('keeps autofilling the slug across every keystroke, not just the first', () => {
    const fixture = TestBed.createComponent(RegisterStartPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance as unknown as {
      title: string;
      slug: string;
      onTitleChange(value: string): void;
    };

    // [(ngModel)]="title" desugars to its own (ngModelChange) listener,
    // registered before the template's explicit (ngModelChange)="onTitleChange($event)"
    // — so by the time onTitleChange runs, `title` already holds the NEW
    // value. Simulate that exact ordering: assign `title` first, then call
    // the handler, for each keystroke.
    component.title = 'Ag';
    component.onTitleChange('Ag');
    expect(component.slug).toBe('ag');

    component.title = 'Agent';
    component.onTitleChange('Agent');
    expect(component.slug).toBe('agent');

    component.title = 'Agent Walk Test School';
    component.onTitleChange('Agent Walk Test School');
    expect(component.slug).toBe('agent-walk-test-school');
  });

  it('preserves a hand-typed slug while the title keeps changing', () => {
    const fixture = TestBed.createComponent(RegisterStartPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance as unknown as {
      title: string;
      slug: string;
      onTitleChange(value: string): void;
    };

    component.title = 'Agent Walk Test School';
    component.onTitleChange('Agent Walk Test School');
    expect(component.slug).toBe('agent-walk-test-school');

    // The visitor overwrites the autofilled slug with their own.
    component.slug = 'my-school';

    component.title = 'Agent Walk Test School Two';
    component.onTitleChange('Agent Walk Test School Two');
    expect(component.slug).toBe('my-school');

    component.title = 'Agent Walk Test School Two Three';
    component.onTitleChange('Agent Walk Test School Two Three');
    expect(component.slug).toBe('my-school');
  });
});

function setupCountry(draftCountryID?: string) {
  sessionStorage.clear();
  if (draftCountryID !== undefined) {
    seedDraft(draftCountryID);
  }
  TestBed.configureTestingModule({
    imports: [RegisterCountryPageComponent],
    providers: [provideRouter(wizardRoutes), errorLoggerProvider],
  });
  // Spy BEFORE the component is created: the no-draft redirect happens in the
  // constructor, so a spy installed afterwards would never see it.
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
  const fixture = TestBed.createComponent(RegisterCountryPageComponent);
  fixture.detectChanges();
  return {
    fixture,
    navigate,
    component: fixture.componentInstance as unknown as {
      countryID: { (): string; set(v: string): void };
      continueToSignIn(): void;
      skip(): void;
      back(): void;
    },
  };
}

describe('RegisterCountryPageComponent', () => {
  afterEach(() => clearRegistrationDraft());

  it('is a step of its own, carrying the searchable selector', () => {
    const { fixture } = setupCountry('');
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('sneat-country-input')).not.toBeNull();
    expect(host.textContent).toContain('Step 2 of 3');
    // It names the school it is asking about, so the step is never orphaned.
    expect(host.textContent).toContain(DRAFT_TITLE);
  });

  it('persists the chosen country into the draft and continues to sign-in', () => {
    const { component, navigate } = setupCountry('');
    component.countryID.set('ie');
    component.continueToSignIn();

    // Normalised on the way in, exactly as the old start step did.
    expect(loadRegistrationDraft()?.countryID).toBe('IE');
    expect(navigate).toHaveBeenCalledWith(['/register/sign-in']);
  });

  it('will not continue until a country is chosen', () => {
    const { component, navigate } = setupCountry('');
    component.continueToSignIn();
    expect(navigate).not.toHaveBeenCalledWith(['/register/sign-in']);
  });

  it('goes back to step 1 with the school details intact, keeping the country', () => {
    const { component, navigate } = setupCountry('');
    component.countryID.set('IE');
    component.back();

    const draft = loadRegistrationDraft();
    expect(navigate).toHaveBeenCalledWith(['/register/start']);
    // Back must not be a discard: the name, the address, the requestID and the
    // country just picked all survive the round trip.
    expect(draft?.title).toBe(DRAFT_TITLE);
    expect(draft?.slug).toBe('st-marys-national-school');
    expect(draft?.requestID).toBe('schoolus-school-11111111-2222-3333-4444-555555555555');
    expect(draft?.countryID).toBe('IE');
  });

  it('restores a country already in the draft', () => {
    const { component } = setupCountry('IE');
    expect(component.countryID()).toBe('IE');
  });

  it('lets a visitor move on without one rather than trapping the funnel', () => {
    const { component, navigate } = setupCountry('');
    component.skip();
    expect(navigate).toHaveBeenCalledWith(['/register/sign-in']);
    expect(loadRegistrationDraft()?.countryID).toBe('');
  });

  it('restarts a deep link that has no draft to attach a country to', () => {
    const { navigate } = setupCountry(undefined);
    expect(navigate).toHaveBeenCalledWith(['/register/start'], { replaceUrl: true });
  });
});

function setupSignIn(options?: {
  authenticated?: boolean;
  registerFails?: boolean;
  manageable?: unknown;
}) {
  sessionStorage.clear();
  seedDraft('IE');

  const calls: IPostCall[] = [];
  const api = {
    post: (endpoint: string, body: Record<string, unknown>) => {
      calls.push({ endpoint, body });
      if (endpoint === 'spaces/list_manageable') {
        return of(options?.manageable ?? { spaces: [] });
      }
      if (endpoint === 'users/init_user_record') {
        return of({});
      }
      return options?.registerFails
        ? throwError(() => new Error('Slug already taken'))
        : of({ spaceID: 'sp1', modules: ['schoolus'], publicSlug: 'x' });
    },
  };
  const authState = {
    authStatus: new BehaviorSubject(options?.authenticated ? 'authenticated' : 'notAuthenticated'),
    authUser: new BehaviorSubject(
      options?.authenticated ? { displayName: 'Alex', email: 'a@b.c', uid: 'u1' } : undefined,
    ),
    signInWith: () => Promise.resolve(undefined),
    fbAuth: {},
  };

  TestBed.configureTestingModule({
    imports: [RegisterSignInPageComponent],
    providers: [
      provideRouter(wizardRoutes),
      errorLoggerProvider,
      { provide: SneatApiService, useValue: api },
      { provide: SneatAuthStateService, useValue: authState },
    ],
  });
  const fixture = TestBed.createComponent(RegisterSignInPageComponent);
  fixture.detectChanges();
  fixture.detectChanges();
  return { fixture, calls, router: TestBed.inject(Router) };
}

/** The names actually listed in the existing-schools aside, if it is rendered. */
function asideListedNames(host: HTMLElement): string[] {
  const aside = host.querySelector('.aside');
  if (!aside) {
    return [];
  }
  return Array.from(aside.querySelectorAll('ion-item')).map((item) =>
    (item.textContent ?? '').trim(),
  );
}

describe('RegisterSignInPageComponent', () => {
  afterEach(() => clearRegistrationDraft());

  it('previews the draft while asking an anonymous visitor to sign in', () => {
    const { fixture, calls } = setupSignIn({ authenticated: false });
    const host = fixture.nativeElement as HTMLElement;
    // Their data stays on screen through sign-in — the point of the step.
    expect(host.textContent).toContain(DRAFT_TITLE);
    expect(host.textContent).toContain('Continue with Google');
    // No create call and no listing before authentication.
    expect(calls).toHaveLength(0);
  });

  it('summarises the draft in exactly one card', () => {
    // Founder, 2026-09-10: "same school names are repeated twice … it's very
    // confusing." One summary, and only one.
    const { fixture } = setupSignIn({
      authenticated: true,
      manageable: { spaces: [{ spaceID: 'sp9', title: 'Old Hall', spaceType: 'company' }] },
    });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('.summary')).toHaveLength(1);
    const summary = host.querySelector('.summary') as HTMLElement;
    expect(summary.textContent).toContain(DRAFT_TITLE);
    expect(summary.textContent).toContain('st-marys-national-school');
    expect(summary.textContent).toContain('IE');
  });

  it('renders no aside at all when the account manages nothing yet', () => {
    const { fixture } = setupSignIn({ authenticated: true, manageable: { spaces: [] } });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.aside')).toBeNull();
    expect(host.textContent).toContain(`Create ${DRAFT_TITLE}`);
  });

  it('shows unrelated schools as a caution that never lists the draft school', () => {
    const { fixture } = setupSignIn({
      authenticated: true,
      manageable: {
        spaces: [
          { spaceID: 'sp9', title: 'Old Hall', spaceType: 'company' },
          { spaceID: 'sp8', title: 'Riverside Academy', spaceType: 'company' },
        ],
      },
    });
    const host = fixture.nativeElement as HTMLElement;
    const aside = host.querySelector('.aside') as HTMLElement;
    expect(aside).not.toBeNull();
    // Warning-styled, and it says in plain words what happens next.
    expect(aside.querySelector('.warning')).not.toBeNull();
    expect(aside.textContent).toContain('You already manage 2 schools');
    expect(aside.textContent).toContain('does not create a new school');
    expect(aside.textContent).toContain(`create “${DRAFT_TITLE}” as a new school`);

    // The list is other people's schools only — the draft is never an item in
    // it, which is the duplication the founder hit.
    const listed = asideListedNames(host);
    expect(listed).toHaveLength(2);
    expect(listed.some((name) => name.includes(DRAFT_TITLE))).toBe(false);

    // And the create button still names what it creates.
    expect(host.textContent).toContain(`Create ${DRAFT_TITLE}`);
  });

  it('calls out a name collision instead of listing it as an unrelated school', () => {
    const { fixture } = setupSignIn({
      authenticated: true,
      manageable: {
        spaces: [
          // Same name, different case and spacing — still the same name.
          { spaceID: 'sp7', title: "  st mary's   national school ", spaceType: 'company' },
          { spaceID: 'sp9', title: 'Old Hall', spaceType: 'company' },
        ],
      },
    });
    const host = fixture.nativeElement as HTMLElement;
    const aside = host.querySelector('.aside') as HTMLElement;
    expect(aside.textContent).toContain('You already manage a school with this name');
    expect(aside.textContent).toContain('two schools called the same thing');

    // The colliding entry is flagged as such, so the repeated words read as one
    // fact rather than two different schools.
    const listed = asideListedNames(host);
    expect(listed.some((name) => name.includes('same name'))).toBe(true);

    // The commit button admits what it is doing.
    expect(host.textContent).toContain(`Create ${DRAFT_TITLE} anyway`);
  });

  it('opens the aside unprompted on a name collision', () => {
    // On a phone the aside starts collapsed — except for the one case it
    // exists to prevent.
    const { fixture } = setupSignIn({
      authenticated: true,
      manageable: { spaces: [{ spaceID: 'sp7', title: DRAFT_TITLE, spaceType: 'company' }] },
    });
    expect(
      (fixture.componentInstance as unknown as { asideOpen(): boolean }).asideOpen(),
    ).toBe(true);
  });

  it('leaves the aside collapsed when the schools are unrelated', () => {
    const { fixture } = setupSignIn({
      authenticated: true,
      manageable: { spaces: [{ spaceID: 'sp9', title: 'Old Hall', spaceType: 'company' }] },
    });
    expect(
      (fixture.componentInstance as unknown as { asideOpen(): boolean }).asideOpen(),
    ).toBe(false);
  });

  it('offers a way back to either earlier step', () => {
    const { fixture, router } = setupSignIn({ authenticated: false });
    const navigate = vi.spyOn(router, 'navigate');
    const component = fixture.componentInstance as unknown as {
      editDetails(): void;
      editCountry(): void;
    };
    component.editDetails();
    expect(navigate).toHaveBeenCalledWith(['/register/start']);
    component.editCountry();
    expect(navigate).toHaveBeenCalledWith(['/register/country']);
  });

  it('creates with the draft requestID, no space type, and moves to the plan step', () => {
    const { fixture, calls, router } = setupSignIn({ authenticated: true });
    const navigate = vi.spyOn(router, 'navigate');
    (fixture.componentInstance as unknown as { create(): void }).create();

    const endpoints = calls.map((c) => c.endpoint);
    expect(endpoints.indexOf('users/init_user_record')).toBeGreaterThanOrEqual(0);
    expect(endpoints.indexOf('users/init_user_record')).toBeLessThan(
      endpoints.indexOf('spaces/register_space'),
    );
    const register = calls.find((c) => c.endpoint === 'spaces/register_space');
    expect(register?.body['extensionID']).toBe('schoolus');
    expect(register?.body['requestID']).toBe('schoolus-school-11111111-2222-3333-4444-555555555555');
    expect(register?.body['countryID']).toBe('IE');
    expect(register?.body['type']).toBeUndefined();
    expect(navigate).toHaveBeenCalledWith(['/register/plan'], { replaceUrl: true });
  });

  it('surfaces a failed create instead of navigating', () => {
    const { fixture, router } = setupSignIn({ authenticated: true, registerFails: true });
    const navigate = vi.spyOn(router, 'navigate');
    (fixture.componentInstance as unknown as { create(): void }).create();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Slug already taken');
    expect(navigate).not.toHaveBeenCalledWith(['/register/plan'], { replaceUrl: true });
  });
});

// The catalogue as it really answers today (verified against
// GET https://api.sneat.cloud/v0/checkout/config?site=schoolus, 2026-09-10).
const CATALOGUE: CheckoutConfig = {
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

async function setupPlan(options?: {
  config?: CheckoutConfig;
  configFails?: boolean;
  countryID?: string;
}) {
  sessionStorage.clear();
  seedDraft(options?.countryID ?? 'IE');
  saveRegisteredResult({
    spaceID: 'sp1',
    spaceType: 'company',
    title: DRAFT_TITLE,
    publicSlug: 'st-marys-national-school',
  });

  const checkout = {
    fetchConfig: () =>
      options?.configFails
        ? Promise.reject(new Error('not sellable'))
        : Promise.resolve(options?.config ?? CATALOGUE),
    createSession: () => Promise.resolve({ clientSecret: 'cs', sessionId: 's', mode: 'test' }),
    sessionStatus: () => Promise.resolve({ status: 'complete', mode: 'test' }),
  };

  TestBed.configureTestingModule({
    imports: [RegisterPlanPageComponent],
    providers: [
      provideRouter(wizardRoutes),
      errorLoggerProvider,
      { provide: CheckoutService, useValue: checkout },
    ],
  });
  const fixture = TestBed.createComponent(RegisterPlanPageComponent);
  fixture.detectChanges();
  // The catalogue arrives on a promise. A macrotask turn drains the whole
  // then/catch chain — whenStable alone lands between its links, which is how
  // the not-sellable branch rendered as neither Business nor its notice.
  await new Promise((resolve) => setTimeout(resolve, 0));
  await fixture.whenStable();
  fixture.detectChanges();
  return {
    fixture,
    host: fixture.nativeElement as HTMLElement,
    component: fixture.componentInstance as unknown as {
      interval: { (): 'month' | 'year'; set(v: 'month' | 'year'): void };
    },
  };
}

describe('register plan pricing arithmetic', () => {
  it('formats money in the currency the catalogue names, not a hardcoded dollar sign', () => {
    // The catalogue's own `currency` decides the symbol. The page used to
    // print "$" regardless, which is how a page reading "$15" preceded a
    // €15.00 charge.
    expect(formatMoney(1500, 'usd')).toContain('15');
    expect(formatMoney(1500, 'eur')).toContain('15');
    expect(formatMoney(1500, 'eur')).not.toBe(formatMoney(1500, 'usd'));
    // Whole amounts lose the noise, fractional ones keep the cents.
    expect(formatMoney(1500, 'usd')).not.toContain('.00');
    expect(formatMoney(1550, 'usd')).toContain('.50');
    // A code Intl rejects must not blank the price out.
    expect(formatMoney(1500, 'not-a-currency')).toBe('NOT-A-CURRENCY 15');
  });

  it('computes the annual saving from the catalogue amounts', () => {
    const monthly = CATALOGUE.plans[0];
    const annual = CATALOGUE.plans[1];
    const saving = annualSavingOf(monthly, annual);
    // 12 × $15 = $180 against $99 → $81, i.e. 45%.
    expect(saving?.amount).toBe(8100);
    expect(saving?.percent).toBe(45);
    expect(saving?.currency).toBe('usd');
  });

  it('claims no saving where none can be proved', () => {
    const monthly = CATALOGUE.plans[0];
    expect(annualSavingOf(monthly, undefined)).toBeUndefined();
    expect(annualSavingOf(undefined, CATALOGUE.plans[1])).toBeUndefined();
    // Mixed currencies cannot be subtracted from each other.
    expect(
      annualSavingOf(monthly, { ...CATALOGUE.plans[1], currency: 'eur' }),
    ).toBeUndefined();
    // An annual price that saves nothing must not advertise a saving.
    expect(
      annualSavingOf(monthly, { ...CATALOGUE.plans[1], amount: 18000 }),
    ).toBeUndefined();
  });
});

describe('RegisterPlanPageComponent', () => {
  afterEach(() => clearRegistrationDraft());

  it('puts each plan’s own button inside its own card', async () => {
    // Founder, 2026-09-10: "'Continue with Free' is outside of free card.
    // Should be in the card."
    const { host } = await setupPlan();
    const free = host.querySelector('.free') as HTMLElement;
    const business = host.querySelector('.business') as HTMLElement;
    expect(free.textContent).toContain('Continue with Free');
    expect(business.textContent).toContain('Continue with Business');

    // And nowhere else on the page.
    const freeButtons = Array.from(host.querySelectorAll('ion-button')).filter((b) =>
      (b.textContent ?? '').includes('Continue with Free'),
    );
    expect(freeButtons).toHaveLength(1);
    expect(free.contains(freeButtons[0])).toBe(true);
  });

  it('orders the Business card details → tabs → price', async () => {
    // Founder, 2026-09-10: "The pricing details should be below monthly/yearly
    // tabs. The plan details above tabs probably."
    const { host } = await setupPlan();
    const business = host.querySelector('.business') as HTMLElement;
    const marks = Array.from(
      business.querySelectorAll('.everything, ion-segment, .price'),
    ).map((el) => (el.tagName === 'ION-SEGMENT' ? 'tabs' : el.className));
    expect(marks).toEqual(['everything', 'tabs', 'price']);
  });

  it('lists what Free includes, from the landing’s live claims', async () => {
    const { host } = await setupPlan();
    const free = host.querySelector('.free') as HTMLElement;
    for (const line of FREE_INCLUDES) {
      expect(free.textContent).toContain(line);
    }
  });

  it('claims no Business differentiator while none is sourced', async () => {
    // The honesty gate: nothing may appear on the Business card that is not in
    // BUSINESS_ADDS, and BUSINESS_ADDS is empty because no authoritative
    // Free-vs-Business difference exists anywhere yet.
    expect(BUSINESS_ADDS).toHaveLength(0);
    const { host } = await setupPlan();
    const business = host.querySelector('.business') as HTMLElement;
    expect(business.textContent).toContain('Everything in Free');
    expect(business.querySelector('ul.includes')).toBeNull();
    expect(business.textContent).toContain('differ only in price');
  });

  it('renders every Business line that IS sourced, and only those', async () => {
    // The seam the founder's decision lands on: a line added to BUSINESS_ADDS
    // renders, with no other change to the page.
    const { host } = await setupPlan();
    const business = host.querySelector('.business') as HTMLElement;
    const rendered = Array.from(business.querySelectorAll('ul.includes li')).map((li) =>
      (li.textContent ?? '').trim(),
    );
    expect(rendered).toEqual([...BUSINESS_ADDS]);
  });

  it('prices in the catalogue’s currency and names it', async () => {
    const { host } = await setupPlan();
    const business = host.querySelector('.business') as HTMLElement;
    expect((business.querySelector('.price') as HTMLElement).textContent).toContain(
      formatMoney(1500, 'usd'),
    );
    expect((business.querySelector('.billing') as HTMLElement).textContent).toContain(
      'Billed monthly in USD',
    );
  });

  it('switches to the annual price and shows the saving as a real number', async () => {
    const { host, component, fixture } = await setupPlan();
    component.interval.set('year');
    fixture.detectChanges();

    const business = host.querySelector('.business') as HTMLElement;
    expect((business.querySelector('.price') as HTMLElement).textContent).toContain(
      formatMoney(9900, 'usd'),
    );
    expect((business.querySelector('.billing') as HTMLElement).textContent).toContain(
      'Billed yearly in USD',
    );
    const saving = business.querySelector('.saving') as HTMLElement;
    expect(saving.textContent).toContain(formatMoney(8100, 'usd'));
    expect(saving.textContent).toContain('45%');
  });

  it('warns a non-US buyer that Stripe may charge another currency', async () => {
    // The catalogue publishes USD and takes no country parameter, yet embedded
    // Checkout charged €15.00 to an Irish buyer on 2026-09-10. The page warns
    // rather than inventing a figure it cannot source.
    const { host } = await setupPlan({ countryID: 'IE' });
    const fx = host.querySelector('.fx') as HTMLElement;
    expect(fx).not.toBeNull();
    expect(fx.textContent).toContain('Prices are set in USD');
    expect(fx.textContent).toContain('local equivalent');
    // No invented EUR figure anywhere on the page.
    expect(host.textContent).not.toContain('€');
  });

  it('does not warn a US buyer about a conversion that will not happen', async () => {
    const { host } = await setupPlan({ countryID: 'US' });
    expect(host.querySelector('.fx')).toBeNull();
  });

  it('renders Free alone, with no dead buy button, when nothing is sellable', async () => {
    const { host } = await setupPlan({ configFails: true });
    expect(host.querySelector('.free')).not.toBeNull();
    expect(host.querySelector('.business')).toBeNull();
    expect(host.textContent).toContain('Continue with Free');
    expect(host.textContent).not.toContain('Continue with Business');
    expect(host.textContent).toContain('Paid plans are being set up');
  });
});

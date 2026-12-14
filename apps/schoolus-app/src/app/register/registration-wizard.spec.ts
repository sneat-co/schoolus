import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
  Router,
} from '@angular/router';
import { SneatApiService } from '@sneat/api';
import { SneatAuthStateService } from '@sneat/auth-core';
import { ErrorLogger } from '@sneat/core';
import {
  CATALOGUE_THREE_TIERS,
  CheckoutService,
  SchoolPlanPickerComponent,
} from '@sneat/extension-schoolus-ui';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { RegisterCountryPageComponent } from './register-country-page.component';
import { RegisterPlanPageComponent } from './register-plan-page.component';
import { RegisterReturnPageComponent } from './register-return-page.component';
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
      options?.authenticated ? { displayName: 'Alex', email: 'a@b.c', uid: 'u1', providerId: 'firebase' } : undefined,
    ),
    signInWith: vi.fn().mockResolvedValue(undefined),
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
  return { fixture, calls, authState, router: TestBed.inject(Router) };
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
    const signIn = host.querySelector('sneat-sign-in');
    expect(signIn?.getAttribute('providers')).toBe('google.com');
    expect(signIn?.hasAttribute('email')).toBe(true);
    expect(signIn?.getAttribute('initial-mode') ?? 'sign-in').toBe('sign-in');
    expect(host.querySelector('ion-input')).toBeNull();
    // No create call and no listing before authentication.
    expect(calls).toHaveLength(0);
  });

  it('keeps the draft and requires confirmation after Google sign-in', async () => {
    const { fixture, calls, authState } = setupSignIn();
    const host = fixture.nativeElement as HTMLElement;
    const actions = host.querySelector('sneat-sign-in')?.actions;
    const signal = new AbortController().signal;
    const draft = loadRegistrationDraft();
    expect(draft).toBeDefined();

    await actions?.signInWithProvider?.('google.com', signal);
    expect(authState.signInWith).toHaveBeenCalledWith('google.com');

    authState.authUser.next({ displayName: 'Visitor', email: 'visitor@example.test', uid: 'u2', providerId: 'google.com' });
    authState.authStatus.next('authenticated');
    fixture.detectChanges();

    expect(host.querySelector('sneat-sign-in')).toBeNull();
    expect(host.textContent).toContain(`Create ${draft?.title}`);
    expect(loadRegistrationDraft()).toEqual(draft);
    expect(calls.map(({ endpoint }) => endpoint)).toEqual(['spaces/list_manageable']);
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
    // Firebase reports providerId "firebase" for an account with several linked
    // providers, which init_user_record rejects with 400. The wizard must not
    // forward it (the server derives the provider from the verified token).
    const initUserRecord = calls.find((c) => c.endpoint === 'users/init_user_record');
    expect(initUserRecord?.body).not.toHaveProperty('authProvider');
    expect(initUserRecord?.body['email']).toBe('a@b.c');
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

// ---------------------------------------------------------------------------
// Step 4 — the plan.
//
// The CARDS themselves (three tiers, seat lines, trial disclosure, currency,
// the "coming" group) belong to SchoolPlanPickerComponent and are proved
// against BOTH catalogue shapes in
// libs/extensions/schoolus/ui/src/lib/plans/school-plan-picker.component.spec.ts.
// What is asserted here is the WIZARD's own half: which school the picker is
// pointed at, which country decides its currency, and where the page sends a
// visitor who has no school at all.
// ---------------------------------------------------------------------------
async function setupPlan(options?: { registered?: boolean; countryID?: string }) {
  sessionStorage.clear();
  seedDraft(options?.countryID ?? 'IE');
  if (options?.registered !== false) {
    saveRegisteredResult({
      spaceID: 'sp1',
      spaceType: 'company',
      title: DRAFT_TITLE,
      publicSlug: 'st-marys-national-school',
    });
  }

  const checkout = {
    fetchConfig: () => Promise.resolve(CATALOGUE_THREE_TIERS),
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
  // The spy goes on BEFORE the component is created: the "nothing registered"
  // redirect happens in the constructor, i.e. inside createComponent.
  const router = TestBed.inject(Router);
  const navigate = vi.spyOn(router, 'navigate');
  const fixture = TestBed.createComponent(RegisterPlanPageComponent);
  fixture.detectChanges();
  // The catalogue arrives on a promise. A macrotask turn drains the whole
  // then/catch chain — whenStable alone lands between its links.
  await new Promise((resolve) => setTimeout(resolve, 0));
  await fixture.whenStable();
  fixture.detectChanges();
  return {
    fixture,
    router,
    navigate,
    host: fixture.nativeElement as HTMLElement,
    picker: fixture.debugElement.query(By.directive(SchoolPlanPickerComponent)),
  };
}

describe('RegisterPlanPageComponent', () => {
  afterEach(() => clearRegistrationDraft());

  it('names the school that was just registered', async () => {
    const { host } = await setupPlan();
    expect(host.textContent).toContain(DRAFT_TITLE);
    expect(host.textContent).toContain('running on Free right now');
  });

  it('points the plan cards at the space that was just created', async () => {
    // The entitlement is keyed to this id: pointing the cards at the wrong
    // one bills a school nobody is looking at.
    const { picker } = await setupPlan();
    expect(picker, 'the plan page renders no cards at all').not.toBeNull();
    const component = picker.componentInstance as unknown as {
      $spaceIDValue(): string;
    };
    expect(component.$spaceIDValue()).toBe('sp1');
  });

  it('quotes the currency of the country given on step 2', async () => {
    const { picker } = await setupPlan({ countryID: 'IE' });
    const host = picker.nativeElement as HTMLElement;
    expect((host.querySelector('.pro .billing') as HTMLElement).textContent).toContain(
      'Billed monthly in EUR',
    );
  });

  it('knows the school is on Free — it was created seconds ago', async () => {
    const { picker } = await setupPlan();
    expect((picker.nativeElement as HTMLElement).textContent).toContain(
      'Your current plan',
    );
  });

  it('sends a visitor with nothing registered back to step 1', async () => {
    // A deep link into /register/plan has no school to bill for.
    const { navigate, host } = await setupPlan({ registered: false });
    expect(navigate).toHaveBeenCalledWith(['/register/start'], { replaceUrl: true });
    expect(host.querySelector('schoolus-plan-picker')).toBeNull();
  });

  it('continues to the welcome step when the visitor stays on Free', async () => {
    const { picker, navigate, fixture } = await setupPlan();
    (picker.componentInstance as { freeChosen: { emit(): void } }).freeChosen.emit();
    fixture.detectChanges();
    expect(navigate).toHaveBeenCalledWith(['/register/welcome'], { replaceUrl: true });
  });
});

// ---------------------------------------------------------------------------
// The return page — what the payer is told they bought.
// ---------------------------------------------------------------------------
async function setupReturn(status: {
  status: string;
  plan?: string | null;
  customerEmail?: string | null;
}) {
  sessionStorage.clear();
  saveRegisteredResult({
    spaceID: 'sp1',
    spaceType: 'company',
    title: DRAFT_TITLE,
  });
  const checkout = {
    fetchConfig: () => Promise.resolve(CATALOGUE_THREE_TIERS),
    createSession: () => Promise.resolve({ clientSecret: 'cs', sessionId: 's', mode: 'test' }),
    sessionStatus: () => Promise.resolve({ ...status, mode: 'test' }),
  };
  TestBed.configureTestingModule({
    imports: [RegisterReturnPageComponent],
    providers: [
      provideRouter(wizardRoutes),
      errorLoggerProvider,
      { provide: CheckoutService, useValue: checkout },
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: {
            queryParamMap: convertToParamMap({ session_id: 'cs_test_1', mode: 'test' }),
          },
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(RegisterReturnPageComponent);
  fixture.detectChanges();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await fixture.whenStable();
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

describe('RegisterReturnPageComponent', () => {
  it('names the tier that was actually bought', async () => {
    // The page used to render a literal "🎉 Business is active" for every
    // purchase — which, once the catalogue sells two paid tiers, tells a Pro
    // buyer they bought something else.
    const pro = await setupReturn({ status: 'complete', plan: 'schoolus-pro' });
    expect(pro.host.textContent).toContain('Pro is active');
    expect(pro.host.textContent).not.toContain('Business is active');
  });

  it('names Business when Business is what was bought, annual included', async () => {
    const business = await setupReturn({
      status: 'complete',
      plan: 'schoolus-business-annual',
    });
    expect(business.host.textContent).toContain('Business is active');
  });

  it('claims no tier when the session carries none', async () => {
    const { host } = await setupReturn({ status: 'complete', plan: null });
    expect(host.textContent).toContain('Your subscription is active');
    expect(host.textContent).not.toContain('Pro is active');
    expect(host.textContent).not.toContain('Business is active');
  });

  it('promises a receipt to the address the session names', async () => {
    const { host } = await setupReturn({
      status: 'complete',
      plan: 'schoolus-pro',
      customerEmail: 'principal@example.ie',
    });
    expect(host.textContent).toContain('principal@example.ie');
    expect(host.textContent).toContain('emailing your receipt');
  });

  it('promises no receipt when the session names no address', async () => {
    const { host } = await setupReturn({ status: 'complete', plan: 'schoolus-pro' });
    expect(host.textContent).not.toContain('receipt');
    expect(host.textContent).toContain('your payment is confirmed');
  });

  it('says plainly that an incomplete session was not charged', async () => {
    const { host } = await setupReturn({ status: 'open' });
    expect(host.textContent).toContain('Payment not confirmed');
    expect(host.textContent).toContain('You have not been charged');
  });
});

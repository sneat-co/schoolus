import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { SneatApiService } from '@sneat/api';
import { SneatAuthStateService } from '@sneat/auth-core';
import { ErrorLogger } from '@sneat/core';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { RegisterStartPageComponent } from './register-start-page.component';
import { RegisterSignInPageComponent } from './register-sign-in-page.component';
import {
  clearRegistrationDraft,
  loadRegistrationDraft,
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
  { path: 'register/sign-in', children: [] },
  { path: 'register/plan', children: [] },
  { path: 'register/welcome', children: [] },
  { path: 'space/:spaceType/:spaceID', children: [] },
  { path: '**', children: [] },
];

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
      countryID: string;
      continueToSignIn(): void;
    };
    component.title = "St Mary's National School";
    component.slug = 'st-marys-national-school';
    component.countryID = 'ie';
    component.continueToSignIn();

    const draft = loadRegistrationDraft();
    expect(draft?.title).toBe("St Mary's National School");
    expect(draft?.countryID).toBe('IE');
    expect(draft?.requestID).toMatch(/^schoolus-school-/);

    // Coming back to edit must keep the SAME requestID: it is what makes a
    // retry replay instead of registering a second school.
    const again = TestBed.createComponent(RegisterStartPageComponent);
    (again.componentInstance as unknown as { continueToSignIn(): void; title: string }).title = 'Renamed';
    (again.componentInstance as unknown as { continueToSignIn(): void }).continueToSignIn();
    expect(loadRegistrationDraft()?.requestID).toBe(draft?.requestID);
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

function setupSignIn(options?: {
  authenticated?: boolean;
  registerFails?: boolean;
  manageable?: unknown;
}) {
  sessionStorage.clear();
  saveRegistrationDraft({
    title: "St Mary's National School",
    slug: 'st-marys-national-school',
    countryID: 'IE',
    requestID: 'schoolus-school-11111111-2222-3333-4444-555555555555',
  });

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
  return { fixture, calls, router: TestBed.inject(Router) };
}

describe('RegisterSignInPageComponent', () => {
  afterEach(() => clearRegistrationDraft());

  it('previews the draft while asking an anonymous visitor to sign in', () => {
    const { fixture, calls } = setupSignIn({ authenticated: false });
    const host = fixture.nativeElement as HTMLElement;
    // Their data stays on screen through sign-in — the point of the step.
    expect(host.textContent).toContain("St Mary's National School");
    expect(host.textContent).toContain('Continue with Google');
    // No create call and no listing before authentication.
    expect(calls).toHaveLength(0);
  });

  it('offers existing schools and a create button once signed in', () => {
    const { fixture } = setupSignIn({
      authenticated: true,
      manageable: { spaces: [{ spaceID: 'sp9', title: 'Old Hall', spaceType: 'company' }] },
    });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Old Hall');
    expect(host.textContent).toContain("Create St Mary's National School");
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

import {
  ChangeDetectionStrategy,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  DOCUMENT,
  effect,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonCard } from '@ionic/angular/ion-card';
import { IonCardContent } from '@ionic/angular/ion-card-content';
import { IonCardHeader } from '@ionic/angular/ion-card-header';
import { IonCardSubtitle } from '@ionic/angular/ion-card-subtitle';
import { IonCardTitle } from '@ionic/angular/ion-card-title';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonItem } from '@ionic/angular/ion-item';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonList } from '@ionic/angular/ion-list';
import { IonNote } from '@ionic/angular/ion-note';
import { IonSpinner } from '@ionic/angular/ion-spinner';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { SneatAuthStateService } from '@sneat/auth-core';
import {
  defineSneatSignIn,
  type SneatSignInActions,
  type SneatSignInLabels,
} from '@sneat/auth-ui/web-component';
import { EnvConfigToken } from '@sneat/core';
import { switchMap } from 'rxjs';
import {
  IManageableSpace,
  registrationErrorMessage,
  SpaceRegistrationService,
} from './space-registration.service';
import {
  IRegistrationDraft,
  loadRegistrationDraft,
  saveRegisteredResult,
} from './registration-draft.service';

/** Case- and whitespace-insensitive school-name identity, for duplicate detection. */
function normalizeTitle(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Step 3 of registration: the commit point.
 *
 * The visitor's school — everything they typed on the earlier steps — is
 * summarised at the top of this page while they sign in or sign up, so
 * authentication reads as "one step from creating THIS", not as a wall in
 * front of an empty app. Once signed in, one press creates the school.
 *
 * Also the anti-duplicate moment: the schools the account already manages are
 * surfaced here (this is the first step where we CAN know them).
 *
 * Founder, 2026-09-10, on the previous layout: "same school names are repeated
 * twice … I have no idea what happens next, especially if school names are
 * similar. I appreciate idea to show existing schools so user does not create
 * duplicates - but maybe show it as warning at side?" So:
 *
 *  - the draft is summarised exactly ONCE, at the top, and nothing else on the
 *    page presents it a second time;
 *  - existing schools are a warning-styled ASIDE — a side panel from 900px, a
 *    collapsed note under the summary below that — never a card that competes
 *    with the create button for the primary action;
 *  - a school whose name MATCHES the draft is called out as the name collision
 *    it is, rather than listed as if it were an unrelated school, and the
 *    create button then says "anyway";
 *  - every piece of copy names what the next press actually does.
 */
@Component({
  selector: 'schoolus-register-sign-in-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonList,
    IonItem,
    IonLabel,
    IonNote,
    IonSpinner,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>
          <a class="wordmark" [attr.href]="canLeaveSignIn() ? 'https://school-portal.app' : null">School<span>Portal</span></a>
        </ion-title>
        <ion-buttons slot="end">
          <ion-button
            fill="clear"
            size="small"
            [disabled]="!canLeaveSignIn()"
            [href]="canLeaveSignIn() ? 'https://school-portal.app' : undefined"
          >
            Back to site
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <div class="focused">
        @if (draft; as d) {
          <!-- THE summary. Shown once; nothing below repeats it. -->
          <ion-card class="summary">
            <ion-card-header>
              <p class="step"><ion-note>Step 3 of 3 · about to be created</ion-note></p>
              <ion-card-title>{{ d.title }}</ion-card-title>
              <ion-card-subtitle>
                school-portal.app/s/{{ d.slug || 'your-school' }}
                @if (d.countryID) {
                  · {{ d.countryID }}
                }
              </ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              <ion-button fill="clear" size="small" [disabled]="!canLeaveSignIn()" (click)="editDetails()">Edit details</ion-button>
              <ion-button fill="clear" size="small" [disabled]="!canLeaveSignIn()" (click)="editCountry()">
                {{ d.countryID ? 'Change country' : 'Add country' }}
              </ion-button>
            </ion-card-content>
          </ion-card>

          <!-- The two-column split only exists when there IS an aside;
               otherwise the sign-in card would sit next to an empty 20rem
               column, which is the wasted whitespace this layout is meant to
               avoid. -->
          <div class="cols" [class.with-aside]="showAside()">
            @if (showAside()) {
              <div class="aside">
                <ion-button
                  class="aside-toggle"
                  expand="block"
                  fill="clear"
                  size="small"
                  color="warning"
                  (click)="toggleAside()"
                >
                  {{ asideOpen() ? 'Hide' : 'Show' }} the
                  {{ existing().length === 1 ? 'school' : existing().length + ' schools' }}
                  you already manage
                </ion-button>
                <div class="aside-body" [class.open]="asideOpen()">
                  <ion-card class="warning">
                    <ion-card-header>
                      <ion-card-title class="aside-title">
                        @if (duplicates().length) {
                          You already manage a school with this name
                        } @else if (existing().length === 1) {
                          You already manage one school
                        } @else {
                          You already manage {{ existing().length }} schools
                        }
                      </ion-card-title>
                    </ion-card-header>
                    <ion-card-content>
                      @if (duplicates().length) {
                        <p>
                          <ion-note>
                            “{{ d.title }}” is the name of a school already in your
                            account. Creating another leaves you with two schools
                            called the same thing. Open the existing one, or continue
                            below to create a second one anyway.
                          </ion-note>
                        </p>
                      } @else {
                        <p>
                          <ion-note>
                            Opening one of them does not create a new school.
                            Continue below to create “{{ d.title }}” as a new school.
                          </ion-note>
                        </p>
                      }
                      <ion-list>
                        @for (space of existing(); track space.spaceID) {
                          <ion-item button (click)="openExisting(space)">
                            <ion-label class="ion-text-wrap">
                              {{ space.title }}
                              @if (isDuplicate(space)) {
                                <ion-note color="warning"> · same name</ion-note>
                              }
                            </ion-label>
                          </ion-item>
                        }
                      </ion-list>
                      <p>
                        <ion-note>Opening a school leaves this registration.</ion-note>
                      </p>
                    </ion-card-content>
                  </ion-card>
                </div>
              </div>
            }

            <div class="main">
              @if (!isAuthenticated()) {
                <ion-card>
                  <ion-card-header>
                    <ion-card-title>One step left</ion-card-title>
                    <ion-card-subtitle>
                      Sign in — your school will be owned by your Sneat App account
                    </ion-card-subtitle>
                  </ion-card-header>
                  <ion-card-content>
                    <sneat-sign-in
                      providers="google.com"
                      email
                      [actions]="signInActions"
                      [labels]="signInLabels"
                    ></sneat-sign-in>
                  </ion-card-content>
                </ion-card>
              } @else {
                <ion-card>
                  <ion-card-content>
                    <p><ion-note>Signed in as {{ signedInAs() }}</ion-note></p>
                    @if (error(); as message) {
                      <p><ion-note color="danger">{{ message }}</ion-note></p>
                    }
                    <!-- The button names what it creates, so it can never be
                         confused with opening one of the schools listed aside. -->
                    <ion-button expand="block" [disabled]="busy()" (click)="create()">
                      @if (busy()) {
                        <ion-spinner name="dots" />
                      } @else if (duplicates().length) {
                        Create {{ d.title }} anyway
                      } @else {
                        Create {{ d.title }}
                      }
                    </ion-button>
                  </ion-card-content>
                </ion-card>
              }
            </div>
          </div>
        } @else {
          <!-- Deep link with no draft: nothing to summarise, start over. -->
          <ion-card>
            <ion-card-content>
              <ion-button expand="block" (click)="editDetails()">Start your registration</ion-button>
            </ion-card-content>
          </ion-card>
        }
      </div>
    </ion-content>
  `,
  styles: `
    sneat-sign-in {
      color: var(--ion-text-color);
      --sneat-sign-in-accent: var(--ion-color-primary);
      --sneat-sign-in-accent-text: var(--ion-color-primary-contrast);
      --sneat-sign-in-surface: var(--ion-card-background, var(--ion-background-color));
    }
    .focused {
      max-width: 56rem;
      margin: 0 auto;
      padding-top: 1.5rem;
    }
    .wordmark {
      color: var(--ion-text-color);
      text-decoration: none;
      font-weight: 700;
    }
    .wordmark span {
      color: var(--ion-color-primary);
    }
    .summary {
      border-left: 3px solid var(--ion-color-primary);
    }
    .step {
      margin: 0 0 0.25rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      font-size: 0.7rem;
    }
    .warning {
      border-left: 3px solid var(--ion-color-warning);
    }
    .aside-title {
      font-size: 1rem;
    }
    /* Narrow: the aside is a collapsed note directly under the summary. */
    .aside-body {
      display: none;
    }
    .aside-body.open {
      display: block;
    }
    /* Wide: a genuine side panel, always open, no toggle. Explicit grid
       placement means DOM order can keep the aside next to the summary on
       narrow screens while it sits to the right here. */
    @media (min-width: 900px) {
      .cols.with-aside {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 20rem;
        gap: 0.5rem;
        align-items: start;
      }
      .cols.with-aside > .main {
        grid-column: 1;
        grid-row: 1;
      }
      .cols.with-aside > .aside {
        grid-column: 2;
        grid-row: 1;
      }
      .aside-toggle {
        display: none;
      }
      .aside-body {
        display: block;
      }
    }
  `,
})
export class RegisterSignInPageComponent {
  private readonly router = inject(Router);
  private readonly authState = inject(SneatAuthStateService);
  private readonly registration = inject(SpaceRegistrationService);
  private readonly document = inject(DOCUMENT);
  private readonly providerRedirects =
    inject(EnvConfigToken, { optional: true })?.signInMethod === 'redirect';

  private readonly signInPending = signal(false);
  readonly canLeaveSignIn = computed(() => !this.signInPending());

  protected readonly draft: IRegistrationDraft | undefined = loadRegistrationDraft();

  protected readonly signInLabels: Partial<SneatSignInLabels> = {
    providerButton: 'Continue with {provider}',
    signIn: 'Sign in & continue',
    signUp: 'Create account & continue',
    createAccount: "I'm new here — create an account",
    backToSignIn: 'I already have an account',
  };
  protected readonly signInActions: SneatSignInActions = {
    signInWithProvider: (provider) =>
      this.runSignIn(() => this.authState.signInWith(provider), this.providerRedirects),
    signInWithEmail: (email, password) =>
      this.runSignIn(() =>
        signInWithEmailAndPassword(this.authState.fbAuth, email, password),
      ),
    signUpWithEmail: (email, password) =>
      this.runSignIn(() =>
        createUserWithEmailAndPassword(this.authState.fbAuth, email, password),
      ),
  };
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly existing = signal<readonly IManageableSpace[]>([]);
  protected readonly asideOpen = signal(false);
  private existingLoaded = false;

  private readonly authStatus = toSignal(this.authState.authStatus);
  private readonly authUser = toSignal(this.authState.authUser);
  protected readonly isAuthenticated = computed(
    () => this.authStatus() === 'authenticated',
  );

  /**
   * The schools already in the account whose name is the one being registered.
   * These are the only reason the same words appear twice on the page, so they
   * are labelled as a name collision rather than listed as unrelated schools.
   */
  protected readonly duplicates = computed(() =>
    this.existing().filter((space) => this.isDuplicate(space)),
  );

  /** There is something to caution about, and an account to caution. */
  protected readonly showAside = computed(
    () => this.isAuthenticated() && this.existing().length > 0,
  );

  constructor() {
    defineSneatSignIn();

    // The first moment we can know the account's schools is right after
    // sign-in — surface them beside the create button, as the anti-duplicate
    // check. An effect (not a computed side effect): loading is work,
    // computeds are for values.
    effect(() => {
      if (this.isAuthenticated() && !this.existingLoaded) {
        this.existingLoaded = true;
        this.registration.listManageableSchools().subscribe({
          next: (spaces) => {
            this.existing.set(spaces);
            // A name collision is the one case worth opening unprompted on a
            // phone: it is the mistake this aside exists to prevent.
            if (this.duplicates().length) {
              this.asideOpen.set(true);
            }
          },
          error: () => this.existing.set([]),
        });
      }
    });
  }

  protected readonly signedInAs = computed(() => {
    const user = this.authUser();
    return user?.displayName || user?.email || user?.uid || '';
  });

  protected isDuplicate(space: IManageableSpace): boolean {
    const draft = this.draft;
    return !!draft && normalizeTitle(space.title) === normalizeTitle(draft.title);
  }

  protected toggleAside(): void {
    this.asideOpen.update((v) => !v);
  }

  protected editDetails(): void {
    void this.router.navigate(['/register/start']);
  }

  protected editCountry(): void {
    void this.router.navigate(['/register/country']);
  }

  private async runSignIn(
    action: () => Promise<unknown>,
    redirects = false,
  ): Promise<unknown> {
    if (this.signInPending()) {
      throw new Error('Sign-in is already in progress.');
    }
    this.signInPending.set(true);
    // Firebase can adopt the session after the widget disconnects. Guard the
    // document while it is still pending, except for OAuth's own redirect.
    const browser = redirects ? null : this.document.defaultView;
    const warnBeforeLeaving = (event: BeforeUnloadEvent): void => event.preventDefault();
    browser?.addEventListener('beforeunload', warnBeforeLeaving);
    try {
      return await action();
    } finally {
      browser?.removeEventListener('beforeunload', warnBeforeLeaving);
      this.signInPending.set(false);
    }
  }

  protected openExisting(space: IManageableSpace): void {
    void this.router.navigate(['space', space.spaceType, space.spaceID]);
  }

  protected create(): void {
    const draft = this.draft;
    if (!draft || !this.isAuthenticated() || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.error.set('');
    const user = this.authUser();
    this.registration
      // The users/{uid} record must exist before register_space — a brand-new
      // account's first API call is this one.
      .ensureUserRecord({
        email: user?.email,
        emailVerified: user?.emailVerified,
        displayName: user?.displayName,
      })
      .pipe(
        switchMap(() =>
          this.registration.registerSchool({
            title: draft.title,
            // Minted when the draft began; stable across sign-in and retries,
            // so a resubmit replays instead of creating a second school.
            requestID: draft.requestID,
            countryID: draft.countryID || undefined,
            slug: draft.slug || undefined,
          }),
        ),
      )
      .subscribe({
        next: (school) => {
          this.busy.set(false);
          saveRegisteredResult({
            spaceID: school.spaceID,
            spaceType: 'company',
            title: draft.title,
            publicSlug: school.publicSlug,
          });
          void this.router.navigate(['/register/plan'], { replaceUrl: true });
        },
        error: (err: unknown) => {
          this.busy.set(false);
          // A registration that failed must read as failed — with the real
          // reason: the generic fallback hid a missing-user-record 500.
          this.error.set(
            registrationErrorMessage(err, 'We could not register your school. Please try again.'),
          );
        },
      });
  }
}

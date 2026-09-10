import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonCard } from '@ionic/angular/ion-card';
import { IonCardContent } from '@ionic/angular/ion-card-content';
import { IonCardHeader } from '@ionic/angular/ion-card-header';
import { IonCardSubtitle } from '@ionic/angular/ion-card-subtitle';
import { IonCardTitle } from '@ionic/angular/ion-card-title';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonInput } from '@ionic/angular/ion-input';
import { IonItem } from '@ionic/angular/ion-item';
import { IonList } from '@ionic/angular/ion-list';
import { IonNote } from '@ionic/angular/ion-note';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import {
  loadRegistrationDraft,
  newDraftRequestID,
  saveRegistrationDraft,
  slugifyName,
} from './registration-draft.service';

/**
 * Step 1 of registration: the form, before any mention of an account.
 *
 * Deliberately UNGUARDED — the previous single-page flow sat behind an
 * AuthGuard, so the first thing a visitor saw was a stock login page: a
 * sign-in wall before any value, which is where registrations die. Here the
 * visitor invests in their school first; sign-in comes at the commit step,
 * with everything they typed still on screen.
 *
 * The country selector used to sit on this step, immediately above the
 * Continue button. Founder, 2026-09-10: "country selection should be separate
 * step … it's confusing" — a picker that expands a searchable list in place,
 * directly above the button that leaves the page, reads as part of the button.
 * It now has its own step, and this one asks two questions.
 */
@Component({
  selector: 'schoolus-register-start-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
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
    IonInput,
    IonNote,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>
          <a class="wordmark" href="https://school-portal.app">School<span>Portal</span></a>
        </ion-title>
        <ion-buttons slot="end">
          <ion-button fill="clear" size="small" href="https://school-portal.app">
            Back to site
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <div class="focused">
        <ion-card>
          <ion-card-header>
            <p class="step"><ion-note>Step 1 of 3</ion-note></p>
            <ion-card-title>Your school</ion-card-title>
            <ion-card-subtitle>
              Staff become members of the school; students and parents are customers.
            </ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <ion-list>
              <ion-item>
                <ion-input
                  label="School name"
                  labelPlacement="stacked"
                  autocomplete="organization"
                  placeholder="St Mary's National School"
                  [(ngModel)]="title"
                  (ngModelChange)="onTitleChange($event)"
                />
              </ion-item>
              <ion-item>
                <ion-input
                  label="Public web address"
                  labelPlacement="stacked"
                  placeholder="st-marys-national-school"
                  [(ngModel)]="slug"
                />
              </ion-item>
            </ion-list>

            <p>
              <ion-note>school-portal.app/s/{{ slug || 'your-school' }}</ion-note>
            </p>

            <ion-button
              class="continue"
              expand="block"
              [disabled]="!title.trim()"
              (click)="continueToCountry()"
            >
              Continue
            </ion-button>
          </ion-card-content>
        </ion-card>
      </div>
    </ion-content>
  `,
  styles: `
    .focused {
      max-width: 36rem;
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
    .step {
      margin: 0 0 0.25rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      font-size: 0.7rem;
    }
  `,
})
export class RegisterStartPageComponent {
  private readonly router = inject(Router);

  protected title = '';
  protected slug = '';

  // The slug we last derived from the title, so onTitleChange can tell an
  // autofilled slug from a hand-typed one without re-deriving it from
  // `this.title` — by the time the handler runs, [(ngModel)]="title" has
  // already assigned the NEW value to `this.title` (its own ngModelChange
  // listener is registered first, in attribute order), so comparing against
  // slugifyName(this.title) always matched and autofill died after the
  // first keystroke.
  private autoSlug = '';

  // Returning to this step (the preview's "Edit" link, a reload) restores
  // everything typed so far — including the draft's requestID, which must
  // stay stable across the whole attempt.
  private readonly draft = loadRegistrationDraft();

  constructor() {
    if (this.draft) {
      this.title = this.draft.title;
      this.slug = this.draft.slug;
      // Only resume autofill tracking if the restored slug was never
      // hand-edited (still exactly what the title would derive) — otherwise
      // a hand-typed slug must stay untouched by further title edits.
      if (this.draft.slug === slugifyName(this.draft.title)) {
        this.autoSlug = this.draft.slug;
      }
    }
  }

  protected onTitleChange(value: string): void {
    // Only autofill while the visitor has not typed their own slug.
    if (!this.slug || this.slug === this.autoSlug) {
      this.autoSlug = slugifyName(value);
      this.slug = this.autoSlug;
    }
  }

  protected continueToCountry(): void {
    const title = this.title.trim();
    if (!title) {
      return;
    }
    saveRegistrationDraft({
      title,
      slug: this.slug.trim(),
      // The country belongs to the next step now, so this step must carry the
      // existing one through untouched — coming back here to fix a typo in the
      // name must not silently discard a country already chosen.
      countryID: this.draft?.countryID || '',
      requestID: this.draft?.requestID || newDraftRequestID(),
    });
    void this.router.navigate(['/register/country']);
  }
}

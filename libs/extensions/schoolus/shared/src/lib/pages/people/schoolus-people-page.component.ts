import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonItemDivider,
  IonLabel,
  IonList,
  IonNote,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import {
  ContactService,
  ContactusServicesModule,
} from '@sneat/extension-contactus-internal';
import { ICreateContactRequest } from '@sneat/extension-contactus-contract';
import { SpaceBaseComponent } from '@sneat/space-components';
import { ClassName } from '@sneat/ui';
import { switchMap } from 'rxjs';

// People: the school's contacts (students, parents, teachers, staff) read live
// from contactus under `/spaces/{id}/ext/contactus/contacts`. schoolus owns NO
// person data — this screen reads and creates contactus contacts, tagging them
// with a school role. Adding a person routes through ContactService (contactus),
// never a schoolus person record, per the no-forked-primitive rule.
const SCHOOL_ROLES = ['student', 'parent', 'guardian', 'teacher', 'administrator'];

@Component({
  selector: 'schoolus-people-page',
  imports: [
    ReactiveFormsModule,
    ContactusServicesModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonBackButton,
    IonButton,
    IonList,
    IonItem,
    IonItemDivider,
    IonLabel,
    IonNote,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonSpinner,
  ],
  providers: [{ provide: ClassName, useValue: 'SchoolusPeoplePageComponent' }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button [defaultHref]="spacePageUrl('home')" /></ion-buttons>
        <ion-title>People</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <form [formGroup]="form" (ngSubmit)="addPerson()">
        <ion-list>
          <ion-item>
            <ion-input
              label="Add person"
              labelPlacement="stacked"
              formControlName="name"
              placeholder="Full name"
              autocapitalize="words"
            />
          </ion-item>
          <ion-item>
            <ion-select label="Role" formControlName="role" interface="popover">
              @for (r of roles; track r) {
                <ion-select-option [value]="r">{{ r }}</ion-select-option>
              }
            </ion-select>
          </ion-item>
        </ion-list>
        <ion-button expand="block" type="submit" [disabled]="form.invalid || $adding()">
          @if ($adding()) { <ion-spinner name="dots" /> } @else { Add person }
        </ion-button>
      </form>

      <ion-list>
        <ion-item-divider><ion-label>Contacts ({{ $contacts().length }})</ion-label></ion-item-divider>
        @for (c of $contacts(); track c.id) {
          <ion-item>
            <ion-label>
              {{ c.brief.title || '(unnamed)' }}
              @if (c.brief.roles?.length) { <ion-note> · {{ c.brief.roles?.join(', ') }}</ion-note> }
            </ion-label>
            <ion-note slot="end">{{ c.brief.type }}</ion-note>
          </ion-item>
        } @empty {
          <ion-item lines="none">
            <ion-label class="ion-text-wrap">No people yet. Add students, parents and teachers above.</ion-label>
          </ion-item>
        }
      </ion-list>
    </ion-content>
  `,
})
export class SchoolusPeoplePageComponent extends SpaceBaseComponent {
  private readonly contactService = inject(ContactService);
  protected readonly roles = SCHOOL_ROLES;
  protected readonly $adding = signal(false);

  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    role: new FormControl('student', { nonNullable: true }),
  });

  protected readonly $contacts = toSignal(
    this.spaceChanged$.pipe(
      switchMap((space) => this.contactService.watchSpaceContacts(space, 'active')),
    ),
    { initialValue: [] },
  );

  protected addPerson(): void {
    const space = this.space;
    if (this.form.invalid || !space?.id) {
      return;
    }
    this.$adding.set(true);
    const { name, role } = this.form.getRawValue();
    const request = {
      spaceID: space.id,
      status: 'active',
      type: 'person',
      roles: [role],
      basic: { title: name.trim() },
    } as ICreateContactRequest;
    this.contactService.createContact(space, request).subscribe({
      next: () => {
        this.$adding.set(false);
        this.form.reset({ name: '', role });
      },
      error: (err) => {
        this.$adding.set(false);
        this.logError(err, 'Failed to add person');
      },
    });
  }
}

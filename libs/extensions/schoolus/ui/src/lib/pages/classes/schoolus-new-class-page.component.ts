import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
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
  IonList,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import {
  ICreateClassRequest,
  SCHOOLUS_SERVICE,
} from '@sneat/extension-schoolus-contract';
import {
  SpaceBaseComponent,
  SpaceComponentBaseParams,
} from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { schoolusDefaultAcademicYearID } from '../../schoolus-reads';

// New-class form: captures a class title (and optional subject), creates the
// schoolus class record, then navigates to the new class's detail page so the
// user can immediately build its roster (entry → action → exit, replaceUrl so
// Back returns to the list rather than the empty form).
@Component({
  selector: 'schoolus-new-class-page',
  imports: [
    SpaceServiceModule,
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonBackButton,
    IonButton,
    IonList,
    IonItem,
    IonInput,
    IonSpinner,
  ],
  providers: [
    { provide: ClassName, useValue: 'SchoolusNewClassPageComponent' },
    SpaceComponentBaseParams,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button [defaultHref]="spacePageUrl('classes')" />
        </ion-buttons>
        <ion-title>New class</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <form [formGroup]="form" (ngSubmit)="submit()">
        <ion-list>
          <ion-item>
            <ion-input
              label="Class name"
              labelPlacement="stacked"
              formControlName="title"
              placeholder="e.g. Piano Beginners"
              autocapitalize="words"
            />
          </ion-item>
          <ion-item>
            <ion-input
              label="Subject (optional)"
              labelPlacement="stacked"
              formControlName="subject"
              placeholder="e.g. Piano"
            />
          </ion-item>
        </ion-list>
        <ion-button
          expand="block"
          type="submit"
          [disabled]="form.invalid || $submitting()"
        >
          @if ($submitting()) {
            <ion-spinner name="dots" />
          } @else {
            Create class
          }
        </ion-button>
      </form>
    </ion-content>
  `,
})
export class SchoolusNewClassPageComponent extends SpaceBaseComponent {
  private readonly service = inject(SCHOOLUS_SERVICE);
  protected readonly $submitting = signal(false);

  protected readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    subject: new FormControl('', { nonNullable: true }),
  });

  protected submit(): void {
    const space = this.space;
    if (this.form.invalid || !space?.id) {
      return;
    }
    this.$submitting.set(true);
    const { title, subject } = this.form.getRawValue();
    const request: ICreateClassRequest = {
      spaceID: space.id,
      title: title.trim(),
      academicYearID: schoolusDefaultAcademicYearID,
      subjectID: subject.trim() || undefined,
      teacherContactIDs: [],
    };
    this.service.createClass(request).subscribe({
      next: (cls) => {
        this.navigateForwardToSpacePage('class/' + cls.id, {
          replaceUrl: true,
        }).catch(this.logErrorHandler('failed to open new class'));
      },
      error: (err) => {
        this.$submitting.set(false);
        this.logError(err, 'Failed to create class');
      },
    });
  }
}

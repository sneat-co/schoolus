import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { IIdAndBrief } from '@sneat/core';
import {
  CONTACTUS_SPACE_SERVICE,
  IContactBrief,
} from '@sneat/extension-contactus-contract';
import { memberContactTitle } from '@sneat/extension-contactus-ui';
import { SCHOOLUS_SERVICE } from '@sneat/extension-schoolus-contract';
import {
  SpaceBaseComponent,
  SpaceComponentBaseParams,
} from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { combineLatest, map, of, switchMap } from 'rxjs';
import { schoolusDefaultAcademicYearID } from '../../schoolus-reads';

// Enrol students into a class: pick from the school's existing contactus
// contacts. Enrolling creates a schoolus enrolment overlay that REFERENCES the
// contact id — no personal details are copied. Already-enrolled contacts are
// shown as such and cannot be double-enrolled.
@Component({
  selector: 'schoolus-enrol-student-page',
  imports: [
    SpaceServiceModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonBackButton,
    IonList,
    IonItem,
    IonLabel,
    IonNote,
    IonIcon,
  ],
  providers: [
    { provide: ClassName, useValue: 'SchoolusEnrolStudentPageComponent' },
    SpaceComponentBaseParams,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button [defaultHref]="backHref()" />
        </ion-buttons>
        <ion-title>Enrol students</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-list>
        @for (c of $contacts(); track c.id) {
          @let enrolled = $enrolledIDs().has(c.id);
          <ion-item button [disabled]="enrolled" (click)="enrol(c.id)">
            <ion-icon
              [name]="enrolled ? 'checkmark-circle' : 'person-add-outline'"
              slot="start"
            />
            <ion-label>{{ contactTitle(c) }}</ion-label>
            @if (enrolled) {
              <ion-note slot="end">enrolled</ion-note>
            }
          </ion-item>
        } @empty {
          <ion-item lines="none">
            <ion-label class="ion-text-wrap">
              No contacts yet — add people first, then enrol them here.
            </ion-label>
          </ion-item>
        }
      </ion-list>
    </ion-content>
  `,
})
export class SchoolusEnrolStudentPageComponent extends SpaceBaseComponent {
  private readonly service = inject(SCHOOLUS_SERVICE);
  private readonly contactusSpaceService = inject(CONTACTUS_SPACE_SERVICE);
  private readonly activatedRoute = inject(ActivatedRoute);

  protected readonly $classID = toSignal(
    this.activatedRoute.paramMap.pipe(map((pm) => pm.get('classID') ?? '')),
    { initialValue: '' },
  );

  protected readonly $contacts = toSignal(
    this.spaceIDChanged$.pipe(
      switchMap((spaceID) =>
        spaceID
          ? this.contactusSpaceService.watchContactBriefs(spaceID)
          : of([] as readonly IIdAndBrief<IContactBrief>[]),
      ),
    ),
    { initialValue: [] as readonly IIdAndBrief<IContactBrief>[] },
  );

  private readonly $enrolments = toSignal(
    combineLatest([
      this.spaceChanged$,
      this.activatedRoute.paramMap.pipe(map((pm) => pm.get('classID') ?? '')),
    ]).pipe(
      switchMap(([space, classID]) =>
        this.service.watchEnrolments(space, classID),
      ),
    ),
    { initialValue: [] },
  );

  protected readonly $enrolledIDs = computed(
    () => new Set(this.$enrolments().map((e) => e.studentContactID)),
  );

  protected contactTitle(contact: IIdAndBrief<IContactBrief>): string {
    return memberContactTitle(contact);
  }

  protected backHref(): string {
    return this.spacePageUrl('class/' + this.$classID());
  }

  protected enrol(studentContactID: string): void {
    const space = this.space;
    const classID = this.$classID();
    if (!space?.id || !classID) {
      return;
    }
    this.service
      .enrolStudent({
        spaceID: space.id,
        studentContactID,
        classID,
        academicYearID: schoolusDefaultAcademicYearID,
      })
      .subscribe({
        error: this.logErrorHandler('Failed to enrol student'),
      });
  }
}

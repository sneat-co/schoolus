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
  IonItem,
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import {
  ContactService,
  ContactusServicesModule,
} from '@sneat/extension-contactus-internal';
import {
  AttendanceStatus,
  SCHOOLUS_SERVICE,
} from '@sneat/extension-schoolus-contract';
import { SpaceBaseComponent } from '@sneat/space-components';
import { ClassName } from '@sneat/ui';
import { combineLatest, map, switchMap } from 'rxjs';

// Per-lesson attendance: for the class's roster on a given day, mark each
// enrolled student present / absent / late / excused. Marks are written as one
// idempotent record per (lesson, enrolment) so re-marking overwrites. The MVP
// keys the "lesson" by class + today's date (a synthetic session id) until
// calendarius-backed lessons are wired.
const STATUSES: AttendanceStatus[] = ['present', 'absent', 'late', 'excused'];

@Component({
  selector: 'schoolus-attendance-page',
  imports: [
    ContactusServicesModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonBackButton,
    IonList,
    IonItem,
    IonLabel,
    IonText,
    IonSegment,
    IonSegmentButton,
  ],
  providers: [{ provide: ClassName, useValue: 'SchoolusAttendancePageComponent' }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button [defaultHref]="backHref()" /></ion-buttons>
        <ion-title>Attendance · {{ today }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-list>
        @for (e of $roster(); track e.id) {
          <ion-item>
            <ion-label>{{ $contactName().get(e.studentContactID) || e.studentContactID }}</ion-label>
          </ion-item>
          <ion-item lines="full">
            <ion-segment
              [value]="$statusByEnrolment().get(e.id) || ''"
              (ionChange)="mark(e.id, $event)"
            >
              @for (s of statuses; track s) {
                <ion-segment-button [value]="s"><ion-label>{{ s }}</ion-label></ion-segment-button>
              }
            </ion-segment>
          </ion-item>
        } @empty {
          <ion-item lines="none">
            <ion-text>No students enrolled — enrol students before taking attendance.</ion-text>
          </ion-item>
        }
      </ion-list>
    </ion-content>
  `,
})
export class SchoolusAttendancePageComponent extends SpaceBaseComponent {
  private readonly service = inject(SCHOOLUS_SERVICE);
  private readonly contactService = inject(ContactService);
  private readonly activatedRoute = inject(ActivatedRoute);

  protected readonly statuses = STATUSES;
  protected readonly today = new Date().toISOString().slice(0, 10);

  protected readonly $classID = toSignal(
    this.activatedRoute.paramMap.pipe(map((pm) => pm.get('classID') ?? '')),
    { initialValue: '' },
  );

  // Synthetic per-day lesson id until calendarius lessons are wired.
  protected readonly $lessonID = computed(() => `${this.$classID()}:${this.today}`);

  private readonly ctx$ = combineLatest([
    this.spaceChanged$,
    this.activatedRoute.paramMap.pipe(map((pm) => pm.get('classID') ?? '')),
  ]);

  protected readonly $roster = toSignal(
    this.ctx$.pipe(switchMap(([space, classID]) => this.service.watchEnrolments(space, classID))),
    { initialValue: [] },
  );

  private readonly $attendance = toSignal(
    combineLatest([this.spaceChanged$, this.activatedRoute.paramMap]).pipe(
      switchMap(([space, pm]) =>
        this.service.watchAttendanceForLesson(
          space,
          `${pm.get('classID') ?? ''}:${this.today}`,
        ),
      ),
    ),
    { initialValue: [] },
  );

  protected readonly $statusByEnrolment = computed(() => {
    const m = new Map<string, AttendanceStatus>();
    for (const a of this.$attendance()) {
      m.set(a.enrolmentID, a.status);
    }
    return m;
  });

  private readonly $contacts = toSignal(
    this.spaceChanged$.pipe(
      switchMap((space) => this.contactService.watchSpaceContacts(space, 'active')),
    ),
    { initialValue: [] },
  );

  protected readonly $contactName = computed(() => {
    const m = new Map<string, string>();
    for (const c of this.$contacts()) {
      m.set(c.id, c.brief.title || '(unnamed)');
    }
    return m;
  });

  protected backHref(): string {
    return this.spacePageUrl('class/' + this.$classID());
  }

  protected mark(enrolmentID: string, event: Event): void {
    const status = (event as CustomEvent).detail?.value as AttendanceStatus;
    const space = this.space;
    if (!status || !space?.id) {
      return;
    }
    this.service
      .markAttendance({
        spaceID: space.id,
        lessonID: this.$lessonID(),
        enrolmentID,
        status,
        markedByContactID: this.currentUserId ?? '',
      })
      .subscribe({
        error: this.logErrorHandler('Failed to mark attendance'),
      });
  }
}

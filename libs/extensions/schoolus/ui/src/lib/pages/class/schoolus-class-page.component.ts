import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonItemDivider,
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
import '../../schoolus-reads';

// Class detail: the class's header, its roster (enrolments joined to contactus
// names for display only), and the two per-class actions — enrol students and
// mark attendance.
@Component({
  selector: 'schoolus-class-page',
  imports: [
    SpaceServiceModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonBackButton,
    IonButton,
    IonIcon,
    IonList,
    IonItem,
    IonItemDivider,
    IonLabel,
    IonNote,
  ],
  providers: [
    { provide: ClassName, useValue: 'SchoolusClassPageComponent' },
    SpaceComponentBaseParams,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button [defaultHref]="spacePageUrl('classes')" />
        </ion-buttons>
        <ion-title>{{ $class()?.title || 'Class' }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-button
        expand="block"
        [routerLink]="spacePageUrl('class/' + $classID() + '/attendance')"
      >
        <ion-icon name="checkbox-outline" slot="start" /> Mark attendance
      </ion-button>
      <ion-button
        expand="block"
        fill="outline"
        [routerLink]="spacePageUrl('class/' + $classID() + '/enrol')"
      >
        <ion-icon name="person-add-outline" slot="start" /> Enrol students
      </ion-button>

      <ion-list>
        <ion-item-divider>
          <ion-label>Roster ({{ $roster().length }})</ion-label>
        </ion-item-divider>
        @for (e of $roster(); track e.id) {
          <ion-item>
            <ion-icon name="person-outline" slot="start" />
            <ion-label>
              {{ $contactName().get(e.studentContactID) || e.studentContactID }}
            </ion-label>
            <ion-note slot="end">{{ e.status }}</ion-note>
          </ion-item>
        } @empty {
          <ion-item lines="none">
            <ion-label class="ion-text-wrap">
              No students enrolled yet. Use "Enrol students".
            </ion-label>
          </ion-item>
        }
      </ion-list>
    </ion-content>
  `,
})
export class SchoolusClassPageComponent extends SpaceBaseComponent {
  private readonly service = inject(SCHOOLUS_SERVICE);
  private readonly contactusSpaceService = inject(CONTACTUS_SPACE_SERVICE);
  private readonly activatedRoute = inject(ActivatedRoute);

  protected readonly $classID = toSignal(
    this.activatedRoute.paramMap.pipe(map((pm) => pm.get('classID') ?? '')),
    { initialValue: '' },
  );

  private readonly ctx$ = combineLatest([
    this.spaceChanged$,
    this.activatedRoute.paramMap.pipe(map((pm) => pm.get('classID') ?? '')),
  ]);

  protected readonly $class = toSignal(
    this.ctx$.pipe(
      switchMap(([space, classID]) => this.service.watchClass(space, classID)),
    ),
    { initialValue: undefined },
  );

  protected readonly $roster = toSignal(
    this.ctx$.pipe(
      switchMap(([space, classID]) =>
        this.service.watchEnrolments(space, classID),
      ),
    ),
    { initialValue: [] },
  );

  private readonly $contacts = toSignal(
    this.spaceIDChanged$.pipe(
      switchMap((spaceID) =>
        spaceID
          ? this.contactusSpaceService.watchContactBriefs(spaceID)
          : of([] as readonly IIdAndBrief<IContactBrief>[]),
      ),
    ),
    { initialValue: [] as readonly IIdAndBrief<IContactBrief>[] },
  );

  protected readonly $contactName = computed(() => {
    const names = new Map<string, string>();
    for (const contact of this.$contacts()) {
      names.set(contact.id, memberContactTitle(contact));
    }
    return names;
  });
}

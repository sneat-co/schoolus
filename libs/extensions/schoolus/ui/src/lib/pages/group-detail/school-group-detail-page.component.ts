import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonCard,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonMenuButton,
  IonSkeletonText,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { IIdAndBrief } from '@sneat/core';
import {
  CONTACTUS_SPACE_SERVICE,
  IContactBrief,
} from '@sneat/extension-contactus-contract';
import { memberContactTitle } from '@sneat/extension-contactus-ui';
import {
  SpaceBaseComponent,
  SpaceComponentBaseParams,
} from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { combineLatest, of } from 'rxjs';
import { catchError, distinctUntilChanged, map, switchMap } from 'rxjs/operators';
import { membersOfGroup, resolveGroupName } from '../../school-groups';

// One Group's roster — school-groups#REQ:group-roster: the Group's name, a
// link back up to the school's Groups, and its members, each linking to
// their own single canonical details page.
@Component({
  selector: 'schoolus-school-group-detail-page',
  templateUrl: './school-group-detail-page.component.html',
  imports: [
    SpaceServiceModule,
    RouterLink,
    IonBackButton,
    IonButton,
    IonButtons,
    IonCard,
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonMenuButton,
    IonSkeletonText,
    IonText,
    IonTitle,
    IonToolbar,
  ],
  providers: [
    { provide: ClassName, useValue: 'SchoolGroupDetailPageComponent' },
    SpaceComponentBaseParams,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchoolGroupDetailPageComponent extends SpaceBaseComponent {
  private readonly contactusSpaceService = inject(CONTACTUS_SPACE_SERVICE);

  private readonly $groupID = toSignal(
    this.route.paramMap.pipe(map((p) => p.get('groupID') ?? '')),
    { initialValue: '' },
  );

  protected readonly $allContacts = signal<
    readonly IIdAndBrief<IContactBrief>[] | undefined
  >(undefined);
  protected readonly $error = signal<string | undefined>(undefined);

  protected readonly $members = computed(() =>
    membersOfGroup(this.$allContacts(), this.$groupID()),
  );
  protected readonly $name = computed(() =>
    resolveGroupName(this.$allContacts(), this.$groupID()),
  );
  protected readonly $title = computed(() => this.$name() || this.$groupID());

  constructor() {
    super();
    combineLatest([
      this.route.paramMap.pipe(map((p) => p.get('groupID') ?? '')),
      this.spaceIDChanged$.pipe(distinctUntilChanged()),
    ])
      .pipe(
        this.takeUntilDestroyed(),
        switchMap(([, spaceID]) => {
          this.$allContacts.set(undefined);
          this.$error.set(undefined);
          if (!spaceID) {
            return of(undefined);
          }
          return this.contactusSpaceService.watchContactBriefs(spaceID).pipe(
            catchError((err) => {
              this.errorLogger.logError(err, 'Failed to load the group');
              this.$error.set('Failed to load this group.');
              return of(undefined);
            }),
          );
        }),
      )
      .subscribe((contacts) => this.$allContacts.set(contacts));
  }

  protected contactTitle(contact: IIdAndBrief<IContactBrief>): string {
    return memberContactTitle(contact);
  }

  protected personUrl(contactID: string): string {
    return this.spacePageUrl('contact/' + contactID);
  }

  protected listUrl(): string {
    return this.spacePageUrl('groups');
  }

  protected addMemberUrl(): string {
    return this.spacePageUrl('groups/' + this.$groupID() + '/add-member');
  }
}

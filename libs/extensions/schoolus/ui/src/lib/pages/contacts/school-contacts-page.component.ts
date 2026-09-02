import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonBadge,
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
import {
  isPendingMember,
  memberContactTitle,
} from '@sneat/extension-contactus-ui';
import {
  SpaceBaseComponent,
  SpaceComponentBaseParams,
} from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { combineLatest, of } from 'rxjs';
import { catchError, distinctUntilChanged, map, switchMap } from 'rxjs/operators';
import { hasAnyRole, isGroupRole } from '../../school-roles';

// One page, three routes: Teachers, Students and Parents are all the school's
// contacts filtered differently. The filter comes from route data, so adding a
// fourth slice of the same people is a route entry, not a component.
export interface ISchoolContactsRouteData {
  readonly title: string;
  readonly emoji: string;
  readonly roles: readonly string[];
  // The role a new person created from this surface receives.
  readonly createRole: string;
  // When set, the page header offers "Invite" → the invite/:role page.
  //
  // DELIBERATELY ONLY EVER 'teacher'. sneat-club, the blueprint, sets an
  // inviteRole for players AND parents; carrying that across would be a privacy
  // defect rather than a feature, because claiming an invite appends the uid to
  // space.userIDs and the deployed Firestore rules then grant read of the
  // school's ENTIRE subtree. See decision 0001. Asserted by the guard test in
  // schoolus-routing.spec.ts.
  readonly inviteRole?: 'teacher';
}

@Component({
  selector: 'schoolus-school-contacts-page',
  templateUrl: './school-contacts-page.component.html',
  imports: [
    SpaceServiceModule,
    RouterLink,
    IonBackButton,
    IonBadge,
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
    { provide: ClassName, useValue: 'SchoolContactsPageComponent' },
    SpaceComponentBaseParams,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchoolContactsPageComponent extends SpaceBaseComponent {
  protected readonly $pageData = signal<ISchoolContactsRouteData>({
    title: 'People',
    emoji: '👥',
    roles: [],
    createRole: '',
  });
  protected readonly $contacts = signal<
    IIdAndBrief<IContactBrief>[] | undefined
  >(undefined);
  protected readonly $error = signal<string | undefined>(undefined);

  protected readonly $lowerTitle = computed(() =>
    this.$pageData().title.toLowerCase(),
  );
  protected readonly $addUrl = computed(() =>
    this.spacePageUrl('new-person/' + this.$pageData().createRole),
  );

  private readonly contactusSpaceService = inject(CONTACTUS_SPACE_SERVICE);

  constructor() {
    super();
    combineLatest([
      this.route.data,
      this.spaceIDChanged$.pipe(distinctUntilChanged()),
    ])
      .pipe(
        this.takeUntilDestroyed(),
        switchMap(([data, spaceID]) => {
          const pageData = data as unknown as ISchoolContactsRouteData;
          this.$pageData.set(pageData);
          this.$contacts.set(undefined);
          this.$error.set(undefined);
          if (!spaceID) {
            return of(undefined);
          }
          return this.contactusSpaceService.watchContactBriefs(spaceID).pipe(
            map((contacts) =>
              contacts.filter((c) =>
                hasAnyRole(c.brief.roles, pageData.roles),
              ),
            ),
            // catchError INSIDE the switchMap: a failed watch must not complete
            // the outer stream, or switching space would go dead.
            catchError((err) => {
              this.errorLogger.logError(
                err,
                `Failed to load school ${pageData.title.toLowerCase()}`,
              );
              this.$error.set(
                `Failed to load ${pageData.title.toLowerCase()}.`,
              );
              return of(undefined);
            }),
          );
        }),
      )
      .subscribe((contacts) => this.$contacts.set(contacts));
  }

  protected contactTitle(contact: IIdAndBrief<IContactBrief>): string {
    return memberContactTitle(contact);
  }

  // "not joined yet" is only meaningful where a join is intended — i.e. staff.
  // On Students and Parents it would promise a login that is never coming, so
  // it is gated on the surface offering an invite at all.
  protected notJoined(contact: IIdAndBrief<IContactBrief>): boolean {
    return !!this.$pageData().inviteRole && isPendingMember(contact);
  }

  // Group membership rides the same `roles` array under a `group:` prefix, and
  // must never be rendered as a role badge.
  protected visibleRoles(contact: IIdAndBrief<IContactBrief>): readonly string[] {
    return (contact.brief.roles || []).filter((r) => !isGroupRole(r));
  }
}

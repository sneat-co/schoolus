import { Location } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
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
  MemberInvitesService,
  isPendingMember,
  memberContactTitle,
  memberInviteErrorMessage,
} from '@sneat/extension-contactus-ui';
import {
  SpaceBaseComponent,
  SpaceComponentBaseParams,
} from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { combineLatest, of } from 'rxjs';
import { catchError, distinctUntilChanged, map, switchMap } from 'rxjs/operators';
import { isGroupRole, schoolTeacherRoles, hasAnyRole } from '../../school-roles';

// One person at the school: their name, their roles, and — for STAFF only —
// the organiser action that matters, copying their invite link.
@Component({
  selector: 'schoolus-contact-details-page',
  templateUrl: './school-contact-details-page.component.html',
  imports: [
    SpaceServiceModule,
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
    { provide: ClassName, useValue: 'SchoolContactDetailsPageComponent' },
    SpaceComponentBaseParams,
    MemberInvitesService,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchoolContactDetailsPageComponent extends SpaceBaseComponent {
  private readonly contactusSpaceService = inject(CONTACTUS_SPACE_SERVICE);
  private readonly memberInvites = inject(MemberInvitesService);
  private readonly location = inject(Location);

  private readonly $contactID = toSignal(
    this.route.paramMap.pipe(map((p) => p.get('contactID'))),
  );

  protected readonly $contact = signal<
    IIdAndBrief<IContactBrief> | null | undefined
  >(undefined);
  protected readonly $error = signal<string | undefined>(undefined);
  protected readonly $busy = signal(false);
  protected readonly $copied = signal(false);

  protected readonly $title = computed(() => {
    const contact = this.$contact();
    return contact ? memberContactTitle(contact) : 'Person';
  });

  // Group membership rides the `roles` array under a reserved `group:` prefix
  // and is not a role a human should be shown.
  protected readonly $roles = computed(() =>
    (this.$contact()?.brief.roles || []).filter((r) => !isGroupRole(r)),
  );

  // Only STAFF are invited. A student or a parent is a record, not a login —
  // inviting one would append their uid to space.userIDs and hand them read of
  // the whole school (decision 0001). So both the pending badge and the
  // copy-link action are gated on the person actually being staff.
  protected readonly $isStaff = computed(() =>
    hasAnyRole(this.$contact()?.brief.roles, schoolTeacherRoles),
  );
  protected readonly $notJoined = computed(() => {
    const contact = this.$contact();
    return !!contact && this.$isStaff() && isPendingMember(contact);
  });

  constructor() {
    super();
    combineLatest([
      this.route.paramMap.pipe(map((p) => p.get('contactID'))),
      this.spaceIDChanged$.pipe(distinctUntilChanged()),
    ])
      .pipe(
        this.takeUntilDestroyed(),
        switchMap(([contactID, spaceID]) => {
          this.$contact.set(undefined);
          this.$error.set(undefined);
          if (!spaceID || !contactID) {
            return of(undefined);
          }
          return this.contactusSpaceService.watchContactBriefs(spaceID).pipe(
            map((contacts) => contacts.find((c) => c.id === contactID) ?? null),
            catchError((err) => {
              this.errorLogger.logError(err, 'Failed to load the person');
              this.$error.set('Failed to load this person.');
              return of(undefined);
            }),
          );
        }),
      )
      .subscribe((contact) => this.$contact.set(contact));
  }

  protected copyInviteLink(): void {
    const spaceID = this.$spaceID();
    const contactID = this.$contactID();
    if (!spaceID || !contactID || this.$busy() || !this.$isStaff()) {
      return;
    }
    this.$busy.set(true);
    this.$error.set(undefined);
    this.memberInvites
      .linkForMember(spaceID, contactID)
      .pipe(this.takeUntilDestroyed())
      .subscribe({
        next: (invite) => {
          this.$busy.set(false);
          // A school is a `company` Space, so the join route is /join/company.
          // Copying sneat-club's 'team' fallback verbatim would mint links
          // nobody can land on.
          const path = this.location.prepareExternalUrl(
            `/join/${this.$spaceType() || 'company'}?id=${invite.inviteID}`,
          );
          const link = `${window.location.origin}${path}#pin=${invite.pin}`;
          navigator.clipboard
            .writeText(link)
            .then(() => this.$copied.set(true))
            .catch(
              this.errorLogger.logErrorHandler('Failed to copy invite link'),
            );
        },
        error: (err: unknown) => {
          this.$busy.set(false);
          this.$error.set(
            memberInviteErrorMessage(err, 'We could not get the invite link.'),
          );
        },
      });
  }
}

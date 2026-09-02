import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonCard,
  IonContent,
  IonHeader,
  IonItem,
  IonMenuButton,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { IIdAndBrief } from '@sneat/core';
import {
  CONTACTUS_SPACE_SERVICE,
  IContactBrief,
} from '@sneat/extension-contactus-contract';
import { memberInviteErrorMessage } from '@sneat/extension-contactus-ui';
import {
  SpaceBaseComponent,
  SpaceComponentBaseParams,
} from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { forkJoin } from 'rxjs';
import { map, take } from 'rxjs/operators';
import { GroupMemberPickerComponent } from '../../group-member-picker/group-member-picker.component';
import { membersOfGroup, resolveGroupName } from '../../school-groups';
import { GroupMembershipService } from '../../services/group-membership.service';

// Adds one or more EXISTING contacts to an EXISTING Group —
// school-groups#ac:group-membership-tags-one-contact's primary scenario:
// "an administrator adds that student to the Group... contactus/update_contact
// is called with the group:<groupID> role added to that same contact, no new
// contact is created."
@Component({
  selector: 'schoolus-add-group-member-page',
  templateUrl: './add-group-member-page.component.html',
  imports: [
    SpaceServiceModule,
    GroupMemberPickerComponent,
    IonBackButton,
    IonButton,
    IonButtons,
    IonCard,
    IonContent,
    IonHeader,
    IonItem,
    IonMenuButton,
    IonText,
    IonTitle,
    IonToolbar,
  ],
  providers: [
    { provide: ClassName, useValue: 'AddGroupMemberPageComponent' },
    SpaceComponentBaseParams,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddGroupMemberPageComponent extends SpaceBaseComponent {
  private readonly contactusSpaceService = inject(CONTACTUS_SPACE_SERVICE);
  private readonly groupMembership = inject(GroupMembershipService);

  private readonly $groupID = toSignal(
    this.route.paramMap.pipe(map((p) => p.get('groupID') ?? '')),
    { initialValue: '' },
  );

  protected readonly $allContacts = signal<
    readonly IIdAndBrief<IContactBrief>[] | undefined
  >(undefined);
  protected readonly $selectedIDs = signal<readonly string[]>([]);
  protected readonly $adding = signal(false);
  protected readonly $error = signal<string | undefined>(undefined);

  // Only offer people who are not already in this Group.
  protected readonly $candidates = computed(() => {
    const contacts = this.$allContacts();
    if (!contacts) {
      return undefined;
    }
    const memberIDs = new Set(
      membersOfGroup(contacts, this.$groupID()).map((c) => c.id),
    );
    return contacts.filter((c) => !memberIDs.has(c.id));
  });

  protected readonly $groupName = computed(() =>
    resolveGroupName(this.$allContacts(), this.$groupID()),
  );

  constructor() {
    super();
    this.spaceIDChanged$.pipe(this.takeUntilDestroyed()).subscribe((spaceID) => {
      if (!spaceID) {
        this.$allContacts.set(undefined);
        return;
      }
      this.contactusSpaceService
        .watchContactBriefs(spaceID)
        .pipe(this.takeUntilDestroyed())
        .subscribe({
          next: (contacts) => this.$allContacts.set(contacts),
          error: (err: unknown) =>
            this.errorLogger.logError(err, 'Failed to load school contacts'),
        });
    });
  }

  protected onSelectedChange(ids: readonly string[]): void {
    this.$selectedIDs.set(ids);
  }

  protected canAdd(): boolean {
    return this.$selectedIDs().length > 0 && !this.$adding();
  }

  protected groupUrl(): string {
    return this.spacePageUrl('groups/' + this.$groupID());
  }

  protected add(): void {
    const spaceID = this.$spaceID();
    const groupID = this.$groupID();
    const contactIDs = this.$selectedIDs();
    if (!spaceID || !groupID || contactIDs.length === 0 || this.$adding()) {
      return;
    }
    // The normal case: reuse the Group's already-resolved name so every
    // member keeps agreeing on it. Falls back to the raw id only for the
    // edge case school-groups#ac:group-page-shows-roster names — a Group
    // whose last member (and so its only name tag) was removed by
    // something outside this app — which self-heals the Group's name
    // rather than silently refusing to add anyone back to it.
    const groupName = this.$groupName() || groupID;
    this.$adding.set(true);
    this.$error.set(undefined);

    forkJoin(
      contactIDs.map((contactID) =>
        this.groupMembership.addContactToGroup(
          spaceID,
          contactID,
          groupID,
          groupName,
        ),
      ),
    )
      .pipe(take(1), this.takeUntilDestroyed())
      .subscribe({
        next: () => {
          this.navController
            .navigateForward(this.spacePageUrl('groups/' + groupID), {
              replaceUrl: true,
            })
            .catch(
              this.errorLogger.logErrorHandler(
                'Failed to navigate back to the group',
              ),
            );
        },
        error: (err: unknown) => {
          this.$adding.set(false);
          this.$error.set(
            memberInviteErrorMessage(err, 'We could not add them to this group.'),
          );
          this.errorLogger.logError(err, 'Failed to add a group member');
        },
      });
  }
}

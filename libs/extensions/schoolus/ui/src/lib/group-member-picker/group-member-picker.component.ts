import {
  ChangeDetectionStrategy,
  Component,
  computed,
  EventEmitter,
  Input,
  Output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonCheckbox,
  IonItem,
  IonLabel,
  IonList,
  IonSearchbar,
} from '@ionic/angular';
import { IIdAndBrief } from '@sneat/core';
import { IContactBrief } from '@sneat/extension-contactus-contract';
import { memberContactTitle } from '@sneat/extension-contactus-ui';

// A checkbox list of the school's EXISTING contacts, with a name filter.
// Shared by the create-group flow (picking a Group's first members) and the
// add-member flow (picking who joins an existing Group) — one file, per the
// repo's "each UI building block lives in its own file" rule, rather than
// two near-identical pickers drifting apart.
//
// v1 only offers EXISTING contacts here — school-groups#REQ:group-list-and-create
// takes "the Group's name and at least one member", and this is deliberately
// scoped to members the school already has a record for. Creating a BRAND
// NEW person as a Group's first member is not built: it would go through
// contactus/create_contact (task-13's new-person-page), which is a
// perfectly usable two-step path today (add the person, then add them to a
// Group) and keeps this component to one job.
@Component({
  selector: 'schoolus-group-member-picker',
  templateUrl: './group-member-picker.component.html',
  imports: [FormsModule, IonCheckbox, IonItem, IonLabel, IonList, IonSearchbar],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GroupMemberPickerComponent {
  // Candidates to offer. The caller decides who is pickable at all — e.g.
  // the add-member flow passes only contacts NOT already in the Group.
  @Input() set contacts(
    value: readonly IIdAndBrief<IContactBrief>[] | undefined,
  ) {
    this.$contacts.set(value);
    // A candidate that leaves the input (e.g. the caller narrows the list
    // after a search elsewhere) must not leave a stale id selected.
    const ids = new Set((value || []).map((c) => c.id));
    const next = new Set([...this.$selectedIDs()].filter((id) => ids.has(id)));
    if (next.size !== this.$selectedIDs().size) {
      this.$selectedIDs.set(next);
      this.selectedChange.emit([...next]);
    }
  }

  @Output() readonly selectedChange = new EventEmitter<readonly string[]>();

  protected readonly $contacts = signal<
    readonly IIdAndBrief<IContactBrief>[] | undefined
  >(undefined);
  protected readonly $selectedIDs = signal<ReadonlySet<string>>(new Set());
  protected $filterText = '';

  protected readonly $filtered = computed(() => {
    const filter = this.$filterText.trim().toLowerCase();
    const contacts = this.$contacts() || [];
    if (!filter) {
      return contacts;
    }
    return contacts.filter((c) =>
      this.contactTitle(c).toLowerCase().includes(filter),
    );
  });

  protected contactTitle(contact: IIdAndBrief<IContactBrief>): string {
    return memberContactTitle(contact);
  }

  protected isSelected(contactID: string): boolean {
    return this.$selectedIDs().has(contactID);
  }

  protected toggle(contactID: string, checked: boolean): void {
    const next = new Set(this.$selectedIDs());
    if (checked) {
      next.add(contactID);
    } else {
      next.delete(contactID);
    }
    this.$selectedIDs.set(next);
    this.selectedChange.emit([...next]);
  }
}

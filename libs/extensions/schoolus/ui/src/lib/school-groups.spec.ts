import { IIdAndBrief } from '@sneat/core';
import { IContactBrief } from '@sneat/extension-contactus-contract';
import {
  deriveSchoolGroups,
  membersOfGroup,
  resolveGroupName,
} from './school-groups';
import { groupNameRole, groupRole } from './school-roles';

function contact(
  id: string,
  roles: readonly string[],
): IIdAndBrief<IContactBrief> {
  return { id, brief: { type: 'person', roles } as IContactBrief };
}

describe('resolveGroupName', () => {
  it('returns undefined when nobody carries a name tag for this group', () => {
    const contacts = [contact('c1', ['student', groupRole('g-1')])];
    expect(resolveGroupName(contacts, 'g-1')).toBeUndefined();
  });

  it('reads the name off any member carrying it', () => {
    const contacts = [
      contact('c1', [groupRole('g-1'), groupNameRole('g-1', 'Choir')]),
      contact('c2', [groupRole('g-1')]),
    ];
    expect(resolveGroupName(contacts, 'g-1')).toBe('Choir');
  });

  it('ignores name tags belonging to a different group', () => {
    const contacts = [
      contact('c1', [groupRole('g-2'), groupNameRole('g-2', 'Band')]),
    ];
    expect(resolveGroupName(contacts, 'g-1')).toBeUndefined();
  });

  it('resolves deterministically rather than throwing when members disagree', () => {
    // Not the normal v1 flow (every write carries the group's current
    // resolved name) but must not crash if it ever happens.
    const contacts = [
      contact('c1', [groupNameRole('g-1', 'Old Name')]),
      contact('c2', [groupNameRole('g-1', 'New Name')]),
    ];
    expect(resolveGroupName(contacts, 'g-1')).toBe('New Name');
  });

  it('handles no contacts at all', () => {
    expect(resolveGroupName(undefined, 'g-1')).toBeUndefined();
  });
});

describe('deriveSchoolGroups', () => {
  it('returns nothing when no contact carries a group tag', () => {
    const contacts = [contact('c1', ['student'])];
    expect(deriveSchoolGroups(contacts)).toEqual([]);
  });

  it('groups members by groupID and resolves each name', () => {
    const contacts = [
      contact('c1', [
        'student',
        groupRole('g-1'),
        groupNameRole('g-1', 'Wednesday Ensemble'),
      ]),
      contact('c2', [
        'student',
        groupRole('g-1'),
        groupNameRole('g-1', 'Wednesday Ensemble'),
        groupRole('g-2'),
        groupNameRole('g-2', 'Choir'),
      ]),
    ];
    const groups = deriveSchoolGroups(contacts);
    expect(groups).toHaveLength(2);
    const choir = groups.find((g) => g.groupID === 'g-2');
    expect(choir).toEqual({
      groupID: 'g-2',
      name: 'Choir',
      memberIDs: ['c2'],
    });
    const ensemble = groups.find((g) => g.groupID === 'g-1');
    expect(ensemble?.memberIDs).toEqual(['c1', 'c2']);
  });

  it('sorts by resolved name, falling back to the raw id when unnamed', () => {
    const contacts = [
      contact('c1', [groupRole('g-unnamed')]),
      contact('c2', [groupRole('g-2'), groupNameRole('g-2', 'Beginners A1')]),
      contact('c3', [groupRole('g-1'), groupNameRole('g-1', 'Advanced B2')]),
    ];
    const groups = deriveSchoolGroups(contacts);
    expect(groups.map((g) => g.groupID)).toEqual(['g-1', 'g-2', 'g-unnamed']);
  });

  it('never fabricates an empty group: a groupID with zero members cannot appear', () => {
    // school-groups#REQ:group-list-and-create: "an empty Group cannot
    // persist" (decision 0002) — there is nothing to derive it from.
    const contacts = [contact('c1', [groupNameRole('g-1', 'Ghost')])];
    expect(deriveSchoolGroups(contacts)).toEqual([]);
  });

  it('handles no contacts at all', () => {
    expect(deriveSchoolGroups(undefined)).toEqual([]);
  });
});

describe('membersOfGroup', () => {
  it('returns only the contacts carrying this exact group tag', () => {
    const contacts = [
      contact('c1', [groupRole('g-1')]),
      contact('c2', [groupRole('g-2')]),
      contact('c3', ['student']),
    ];
    expect(membersOfGroup(contacts, 'g-1').map((c) => c.id)).toEqual(['c1']);
  });

  it('handles no contacts at all', () => {
    expect(membersOfGroup(undefined, 'g-1')).toEqual([]);
  });
});

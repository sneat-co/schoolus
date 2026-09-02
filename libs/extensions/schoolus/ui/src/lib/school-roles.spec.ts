import {
  GROUP_ROLE_PREFIX,
  groupRole,
  hasAnyRole,
  isGroupRole,
  peopleRolesOf,
  schoolParentRoles,
  schoolStudentRoles,
  schoolTeacherRoles,
} from './school-roles';

describe('school role vocabulary', () => {
  it('writes teacher / student / parent', () => {
    expect(schoolTeacherRoles).toContain('teacher');
    expect(schoolStudentRoles[0]).toBe('student');
    expect(schoolParentRoles).toEqual(['parent']);
  });

  it('puts the school founder in their own staff list', () => {
    // A small academy's owner usually also teaches; matching only `teacher`
    // would leave the person who registered the school off the Teachers page.
    expect(hasAnyRole(['owner'], schoolTeacherRoles)).toBe(true);
    expect(hasAnyRole(['administrator'], schoolTeacherRoles)).toBe(true);
    expect(hasAnyRole(['principal'], schoolTeacherRoles)).toBe(true);
  });

  it('accepts `pupil` as a read-time synonym for `student`', () => {
    // contactus' MemberRoleEducation is
    // administrator | principal | pupil | teacher — there is no `student` in
    // it — so a learner written by another product would otherwise be invisible.
    expect(hasAnyRole(['pupil'], schoolStudentRoles)).toBe(true);
    expect(hasAnyRole(['student'], schoolStudentRoles)).toBe(true);
  });

  it('has no `guardian` anywhere', () => {
    const all = [
      ...schoolTeacherRoles,
      ...schoolStudentRoles,
      ...schoolParentRoles,
    ];
    expect(all).not.toContain('guardian');
  });

  it('keeps each surface disjoint from the others', () => {
    expect(hasAnyRole(['student'], schoolTeacherRoles)).toBe(false);
    expect(hasAnyRole(['parent'], schoolStudentRoles)).toBe(false);
    expect(hasAnyRole(['teacher'], schoolParentRoles)).toBe(false);
  });
});

describe('group tags on the roles array', () => {
  it('namespaces a group id', () => {
    expect(groupRole('g-123')).toBe(GROUP_ROLE_PREFIX + 'g-123');
    expect(isGroupRole(groupRole('g-123'))).toBe(true);
    expect(isGroupRole('student')).toBe(false);
  });

  it('never lets a group tag act as a people role', () => {
    // Group membership rides the same `roles` array, because it is the only
    // field on a contact a live contactus endpoint will write. So every people
    // surface has to filter it out — otherwise a group tag could put someone on
    // the wrong roster, or render as a role badge a human sees.
    const roles = ['student', groupRole('wednesday-ensemble')];
    expect(peopleRolesOf(roles)).toEqual(['student']);
    expect(hasAnyRole(roles, schoolStudentRoles)).toBe(true);
    expect(hasAnyRole(roles, schoolTeacherRoles)).toBe(false);
    expect(hasAnyRole(roles, [groupRole('wednesday-ensemble')])).toBe(false);
  });

  it('handles a contact with no roles at all', () => {
    expect(peopleRolesOf(undefined)).toEqual([]);
    expect(hasAnyRole(undefined, schoolStudentRoles)).toBe(false);
  });
});

import {
  GROUP_NAME_ROLE_PREFIX,
  GROUP_ROLE_PREFIX,
  groupNameRole,
  groupRole,
  hasAnyRole,
  isGroupNameRole,
  isGroupRole,
  isGroupTagRole,
  parseGroupNameRole,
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

describe('the group-name tag paired with a membership tag', () => {
  it('namespaces a group id and an escaped name', () => {
    const role = groupNameRole('g-123', 'Wednesday Ensemble');
    expect(role).toBe(
      GROUP_NAME_ROLE_PREFIX + 'g-123:' + encodeURIComponent('Wednesday Ensemble'),
    );
    expect(isGroupNameRole(role)).toBe(true);
    expect(isGroupNameRole(groupRole('g-123'))).toBe(false);
    expect(isGroupNameRole('student')).toBe(false);
  });

  it('round-trips a name containing reserved characters', () => {
    // encodeURIComponent escapes ':', so a name typed with a colon (or any
    // other punctuation) can never be confused with the groupID/name
    // separator when the tag is parsed back.
    const role = groupNameRole('g-1', 'B1: Intermediate');
    expect(parseGroupNameRole(role)).toEqual({
      groupID: 'g-1',
      name: 'B1: Intermediate',
    });
  });

  it('parses a well-formed tag and rejects everything else', () => {
    expect(parseGroupNameRole(groupNameRole('g-9', 'Choir'))).toEqual({
      groupID: 'g-9',
      name: 'Choir',
    });
    // Not a group-name tag at all.
    expect(parseGroupNameRole('student')).toBeUndefined();
    expect(parseGroupNameRole(groupRole('g-9'))).toBeUndefined();
    // Malformed: no separator between the id and the name.
    expect(parseGroupNameRole(GROUP_NAME_ROLE_PREFIX + 'g-9')).toBeUndefined();
    // Malformed: empty id or empty name either side of the separator.
    expect(parseGroupNameRole(GROUP_NAME_ROLE_PREFIX + ':Choir')).toBeUndefined();
    expect(parseGroupNameRole(GROUP_NAME_ROLE_PREFIX + 'g-9:')).toBeUndefined();
  });

  it('never crashes on a corrupted percent-encoding', () => {
    expect(
      parseGroupNameRole(GROUP_NAME_ROLE_PREFIX + 'g-9:%'),
    ).toBeUndefined();
  });

  it('is excluded from people surfaces the same as the membership tag', () => {
    const roles = [
      'student',
      groupRole('g-123'),
      groupNameRole('g-123', 'Wednesday Ensemble'),
    ];
    expect(isGroupTagRole(groupRole('g-123'))).toBe(true);
    expect(isGroupTagRole(groupNameRole('g-123', 'x'))).toBe(true);
    expect(isGroupTagRole('student')).toBe(false);
    expect(peopleRolesOf(roles)).toEqual(['student']);
    expect(hasAnyRole(roles, schoolStudentRoles)).toBe(true);
  });
});

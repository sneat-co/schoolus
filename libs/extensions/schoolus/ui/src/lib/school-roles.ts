// The school's role vocabulary, and the one rule that keeps it from colliding
// with group membership.
//
// Settled in school-people#REQ:role-strings — do not re-open in a component:
//
//  - WRITE `teacher` | `student` | `parent`. These match schoolus' own
//    published `SchoolRole`, so no upstream change is needed. `IContactBrief.roles`
//    is a plain `readonly string[]` and the backend's `SpaceMemberRole` is a
//    string alias whose "well-known" list is advisory, so they persist fine.
//  - ACCEPT `pupil` on READ only. contactus' own `MemberRoleEducation` union is
//    `administrator | principal | pupil | teacher` — no `student` at all — so a
//    contact written by another product using that vocabulary would be invisible
//    to a `student`-only filter. Reading both costs one array entry.
//  - NEVER use `guardian`. It occurs nowhere in contactus, in Go or TypeScript,
//    despite the platform role catalogue saying "parent/guardian". The role is
//    `parent`; the KIND of relationship is contactus' FamilyMemberRelation.

export const SchoolRoleTeacher = 'teacher';
export const SchoolRoleStudent = 'student';
export const SchoolRoleParent = 'parent';

// Read-only synonym for `student`. Written by nothing in this app — asserted by
// school-people#ac:pupil-is-read-only-synonym.
export const SchoolRoleStudentSynonymPupil = 'pupil';

// A small academy's administrator is usually also a teacher, so the Teachers
// surface matches the administrative roles staff actually hold — otherwise the
// founder is missing from their own staff list.
export const schoolTeacherRoles: readonly string[] = [
  SchoolRoleTeacher,
  'owner',
  'creator',
  'administrator',
  'principal',
];

export const schoolStudentRoles: readonly string[] = [
  SchoolRoleStudent,
  SchoolRoleStudentSynonymPupil,
];

export const schoolParentRoles: readonly string[] = [SchoolRoleParent];

// Group membership rides the same `roles` array under a reserved prefix,
// because it is the only field on a contact that a live endpoint will write:
// contactus has no contact-group route, and `groupIDs` — which exists in the
// published TypeScript contract — is absent from both the create- and
// update-contact request DTOs. See decision 0002.
export const GROUP_ROLE_PREFIX = 'group:';

export function groupRole(groupID: string): string {
  return GROUP_ROLE_PREFIX + groupID;
}

export function isGroupRole(role: string): boolean {
  return role.startsWith(GROUP_ROLE_PREFIX);
}

// Every people surface filters through here, so a group tag can never make
// somebody show up under Teachers, Students or Parents.
export function peopleRolesOf(roles?: readonly string[]): readonly string[] {
  return (roles || []).filter((role) => !isGroupRole(role));
}

export function hasAnyRole(
  contactRoles: readonly string[] | undefined,
  wanted: readonly string[],
): boolean {
  const roles = peopleRolesOf(contactRoles);
  return wanted.some((role) => roles.includes(role));
}

// OQ7's WRITE vocabulary — the only three role strings this app ever writes
// onto a contact. Route DATA (a contacts page's `createRole`) only describes
// what the UI offers; the `new-person/:role` URL segment is user-controlled,
// so its runtime guard (role-param.guard.ts) and the new-person page itself
// both check the actual param against this exact list before it ever reaches
// `create_contact`. Deliberately excludes `pupil` (read-only synonym, never
// written) and `guardian` (nowhere in contactus).
export const SCHOOL_WRITE_ROLES: readonly string[] = [
  SchoolRoleTeacher,
  SchoolRoleStudent,
  SchoolRoleParent,
];

// The only role this app ever invites — see the staff-only boundary test in
// schoolus-routing.spec.ts and the invite/:role runtime guard. Inviting a
// student or a parent would append their uid to space.userIDs and grant read
// of the school's entire subtree (Decision 0001).
export const SCHOOL_INVITE_ROLES: readonly string[] = [SchoolRoleTeacher];

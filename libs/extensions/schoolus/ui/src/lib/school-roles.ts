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

// A Group has no document of its own (decision 0002), so its display name
// has to live somewhere too — school-groups#REQ:group-membership-is-a-tag:
// "A Group's display name MUST be stored on its members' contacts alongside
// the id, so the name survives without a group document." That is a SECOND
// reserved prefix, written onto the same contact at the same time as the
// `group:<id>` membership tag, never on its own.
//
// The name is `encodeURIComponent`-escaped so it can never contain a literal
// `:` — which keeps parsing a single split on the first remaining colon,
// regardless of what the school typed as the group's name.
export const GROUP_NAME_ROLE_PREFIX = 'group-name:';

export function groupNameRole(groupID: string, name: string): string {
  return `${GROUP_NAME_ROLE_PREFIX}${groupID}:${encodeURIComponent(name)}`;
}

export function isGroupNameRole(role: string): boolean {
  return role.startsWith(GROUP_NAME_ROLE_PREFIX);
}

export interface IParsedGroupNameRole {
  readonly groupID: string;
  readonly name: string;
}

// Returns undefined for anything that is not a well-formed group-name tag,
// rather than throwing — a malformed or hand-edited role string must never
// crash a people surface.
export function parseGroupNameRole(
  role: string,
): IParsedGroupNameRole | undefined {
  if (!isGroupNameRole(role)) {
    return undefined;
  }
  const rest = role.slice(GROUP_NAME_ROLE_PREFIX.length);
  const separatorIndex = rest.indexOf(':');
  if (separatorIndex < 0) {
    return undefined;
  }
  const groupID = rest.slice(0, separatorIndex);
  const encodedName = rest.slice(separatorIndex + 1);
  if (!groupID || !encodedName) {
    return undefined;
  }
  try {
    return { groupID, name: decodeURIComponent(encodedName) };
  } catch {
    // A hand-edited or corrupted tag: still must not crash a page render.
    return undefined;
  }
}

// Both group tags — the membership id and its paired display name — are
// reserved the same way: school-groups#REQ:reserved-group-prefix says no
// role-filtered people surface may match them, and no surface that renders
// role badges may render either raw string.
export function isGroupTagRole(role: string): boolean {
  return isGroupRole(role) || isGroupNameRole(role);
}

// Every people surface filters through here, so a group tag — membership or
// name — can never make somebody show up under Teachers, Students or
// Parents, or render as a raw role badge.
export function peopleRolesOf(roles?: readonly string[]): readonly string[] {
  return (roles || []).filter((role) => !isGroupTagRole(role));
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

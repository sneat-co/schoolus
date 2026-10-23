// Deriving Groups from the school's own contacts. There is no group
// document (decision 0002) — a Group's existence, membership and display
// name are all read back out of the `group:` / `group-name:` tags on the
// contacts that carry them (school-roles.ts). This file is the one place
// that reads those tags back into something a page can render; nothing
// here writes anything.

import { IIdAndBrief } from '@sneat/core';
import { IContactBrief } from '@sneat/extension-contactus-contract';
import {
  GROUP_ROLE_PREFIX,
  groupRole,
  isGroupRole,
  parseGroupNameRole,
} from './school-roles';

export interface ISchoolGroupSummary {
  readonly groupID: string;
  // Undefined only if every member's group-name tag is missing or
  // corrupted — the id still identifies the Group, but nothing legible
  // names it. A page should fall back to the raw id when this is absent.
  readonly name: string | undefined;
  readonly memberIDs: readonly string[];
}

type Contacts = readonly IIdAndBrief<IContactBrief>[] | undefined;

// One school-groups#REQ:group-membership-is-a-tag concern lives here: "where
// a Group's members disagree about its name, the surface MUST show the most
// recently written one rather than inventing a merge." IContactBrief carries
// no write timestamp — briefs are the trimmed, denormalised read shape, not
// the document itself — so true write-recency cannot be computed from what
// this app can read. This resolves it by taking the LAST group-name tag
// found while scanning `contacts` in the order the caller supplies, which is
// a documented approximation, not a verified "most recent": in the normal
// v1 flow every member of a Group is tagged with the exact same name at the
// point they are added (school-roles.ts's groupNameRole is always called
// with the Group's current resolved name), so disagreement should not arise
// from this app's own writes at all. This function still resolves
// deterministically rather than throwing or merging if it ever does.
export function resolveGroupName(
  contacts: Contacts,
  groupID: string,
): string | undefined {
  let resolved: string | undefined;
  for (const contact of contacts || []) {
    for (const role of contact.brief.roles || []) {
      const parsed = parseGroupNameRole(role);
      if (parsed?.groupID === groupID) {
        resolved = parsed.name;
      }
    }
  }
  return resolved;
}

// Every Group the school has, derived from who carries its membership tag.
// A groupID with zero members cannot appear here — decision 0002's sharpest
// consequence, "an empty Group cannot persist" — because there is nothing to
// scan but the members themselves.
export function deriveSchoolGroups(
  contacts: Contacts,
): readonly ISchoolGroupSummary[] {
  const memberIDsByGroup = new Map<string, string[]>();
  for (const contact of contacts || []) {
    for (const role of contact.brief.roles || []) {
      if (!isGroupRole(role)) {
        continue;
      }
      const groupID = role.slice(GROUP_ROLE_PREFIX.length);
      if (!groupID) {
        continue;
      }
      const memberIDs = memberIDsByGroup.get(groupID) ?? [];
      memberIDs.push(contact.id);
      memberIDsByGroup.set(groupID, memberIDs);
    }
  }
  return [...memberIDsByGroup.entries()]
    .map(([groupID, memberIDs]) => ({
      groupID,
      name: resolveGroupName(contacts, groupID),
      memberIDs,
    }))
    .sort((a, b) => (a.name ?? a.groupID).localeCompare(b.name ?? b.groupID));
}

// The roster of one Group: the contacts carrying its membership tag, in the
// order they come back from the read. Reused by the Group page and by the
// add-member picker (to exclude people who are already in the Group).
export function membersOfGroup(
  contacts: Contacts,
  groupID: string,
): readonly IIdAndBrief<IContactBrief>[] {
  const tag = groupRole(groupID);
  return (contacts || []).filter((contact) =>
    (contact.brief.roles || []).includes(tag),
  );
}

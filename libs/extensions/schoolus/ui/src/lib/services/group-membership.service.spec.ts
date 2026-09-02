// Reads the SOURCE of the write behind school-groups#ac:group-membership-tags-one-contact
// rather than mocking SneatApiService: the assertion is about which real,
// already-deployed endpoint this app is CAPABLE of calling to tag an existing
// contact into a Group, and a mocked HTTP layer would only prove what one
// fake response did on one run — the platform rule this repo follows
// throughout (see schoolus-routing.spec.ts's create_member guard) is that an
// extension backend is never mocked. (Whether that endpoint's role-write is
// itself server-enforced is version-gated — see group-membership.service.ts's
// header comment; this test only asserts which route is called, not that.)
//
// @ts-expect-error -- ?raw is a Vite feature and carries no type declaration
import serviceSource from './group-membership.service.ts?raw';

describe('GroupMembershipService', () => {
  const stripComments = (source: string): string =>
    source
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('\n')
      .filter((line) => !line.trimStart().startsWith('//'))
      .join('\n');

  const code = stripComments(serviceSource as string);

  it('calls the real, live contactus/update_contact route', () => {
    expect(code).toContain("'contactus/update_contact'");
  });

  it('writes both the membership tag and its paired name tag', () => {
    expect(code).toContain('groupRole(groupID)');
    expect(code).toContain('groupNameRole(groupID, groupName)');
  });

  it('never calls the dead change_member_role route', () => {
    // api4contactus/routes.go has this commented out — it 404s in
    // production. A future "cleanup" that switches to the seemingly more
    // official IContactService.changeContactRole would silently break this
    // write; this guard exists so that switch fails a test instead.
    expect(code).not.toContain('change_member_role');
    expect(code).not.toContain('changeContactRole');
  });

  it('never calls the incomplete CONTACT_SERVICE.updateContact wrapper', () => {
    // The whole point of this file: CONTACT_SERVICE.updateContact() cannot
    // make this call (see the file's own header comment) — it throws before
    // reaching the network for a roles-only request. Calling it here by
    // habit would silently reintroduce that failure.
    expect(code).not.toContain('CONTACT_SERVICE');
    expect(code).not.toContain('.updateContact(');
  });
});

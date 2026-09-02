// This project's other specs never bootstrap Angular (no TestBed anywhere in
// this library's test suite), so nothing else ever loads the JIT compiler.
// schoolus-routing.ts now value-imports Router (role-param.guard.ts, for the
// runtime guards) — a real import of `@angular/router`'s entry module, which
// pulls in `@angular/common`'s PlatformLocation, whose partially-Ivy-compiled
// static factory declaration needs a JIT compiler present to resolve. Must be
// the FIRST import so the compiler is registered before that module
// evaluates. This spec file never runs any of that DI itself — it only
// inspects the schoolusRoutes array as plain data — so this import exists
// purely to satisfy that module-evaluation-time requirement.
import '@angular/compiler';
import { Route } from '@angular/router';
// Vite's ?raw import: the guard below asserts on the SOURCE of the
// add-a-person flow, so it needs the file's text rather than its exports.
// @ts-expect-error -- ?raw is a Vite feature and carries no type declaration
import newPersonSource from './pages/new-person/new-person-page.component.ts?raw';
import { schoolMenuItems } from './school-menu-items';
import { schoolusRoutes } from './schoolus-routing';
import {
  SchoolRoleStudentSynonymPupil,
  schoolParentRoles,
  schoolStudentRoles,
  schoolTeacherRoles,
} from './school-roles';

// import.meta.glob is a Vite/Vitest build-time feature; tsconfig.spec.json
// does not pull in vite/client, so this augments just the one method we use
// rather than widening every ambient type in the project.
declare global {
  interface ImportMeta {
    glob(
      pattern: string,
      options: { eager: true; query: '?raw'; import: 'default' },
    ): Record<string, string>;
  }
}

// Eagerly loads the SOURCE of every routed page component under `pages/`.
// Unlike the single `?raw` import above (which only ever checks
// new-person-page.component.ts), this glob is resolved by the file system at
// test-run time — so a component added under `pages/` tomorrow is picked up
// automatically, with no import to remember to add. See the "binds future
// components" describe block below for what this does and does not cover.
const routedPageSources: Record<string, string> = import.meta.glob(
  './pages/**/*.component.ts',
  { eager: true, query: '?raw', import: 'default' },
);

describe('schoolusRoutes', () => {
  it('has a route for every side-menu item', () => {
    // The menu and the routes are defined separately; a menu item without a
    // route dies with NG04002 the moment a member taps it.
    for (const item of schoolMenuItems) {
      expect(
        schoolusRoutes.some((r) => r.path === item.path),
        `menu item "${item.title}" points at missing route "${item.path}"`,
      ).toBe(true);
    }
  });

  it('lazy-loads every route via loadComponent', () => {
    for (const route of schoolusRoutes) {
      expect(typeof route.loadComponent, `route "${route.path}"`).toBe(
        'function',
      );
    }
  });

  it('serves Teachers, Students and Parents from one component', () => {
    const peoplePaths = ['teachers', 'students', 'parents'];
    const loaders = peoplePaths.map(
      (p) => schoolusRoutes.find((r) => r.path === p)?.loadComponent,
    );
    expect(loaders.every(Boolean)).toBe(true);
    // Same function reference => literally the same component, not three
    // copies that will drift.
    expect(new Set(loaders).size).toBe(1);
  });

  it('exposes the person-details, add-person and invite routes', () => {
    for (const path of ['contact/:contactID', 'new-person/:role', 'invite/:role']) {
      expect(
        schoolusRoutes.some((r) => r.path === path),
        `missing route "${path}"`,
      ).toBe(true);
    }
  });

  it('filters each people surface by its own roles', () => {
    const rolesOf = (path: string) =>
      schoolusRoutes.find((r) => r.path === path)?.data?.['roles'];
    expect(rolesOf('teachers')).toEqual(schoolTeacherRoles);
    expect(rolesOf('students')).toEqual(schoolStudentRoles);
    expect(rolesOf('parents')).toEqual(schoolParentRoles);
  });

  it('accepts `pupil` on the Students surface but never writes it', () => {
    // contactus' own MemberRoleEducation union is
    // administrator | principal | pupil | teacher — it has no `student` at all.
    // So a learner written by another product using that vocabulary would be
    // invisible to a student-only filter. We read both and write only `student`.
    const students = schoolusRoutes.find((r) => r.path === 'students');
    expect(students?.data?.['roles']).toContain(SchoolRoleStudentSynonymPupil);
    expect(students?.data?.['createRole']).toBe('student');

    for (const route of schoolusRoutes) {
      expect(
        route.data?.['createRole'],
        `route "${route.path}" would WRITE the read-only synonym "pupil"`,
      ).not.toBe(SchoolRoleStudentSynonymPupil);
    }
  });

  it('never uses `guardian`, which exists nowhere in contactus', () => {
    // Both this repo's school-people spec and the platform role catalogue talk
    // about "parent/guardian", but `guardian` has zero occurrences in contactus
    // in either Go or TypeScript. The role is `parent`; the KIND of
    // relationship is carried by contactus' FamilyMemberRelation.
    const allRoles = schoolusRoutes.flatMap((r) => [
      ...((r.data?.['roles'] as string[] | undefined) ?? []),
      (r.data?.['createRole'] as string | undefined) ?? '',
    ]);
    expect(allRoles).not.toContain('guardian');
  });
});

// ---------------------------------------------------------------------------
// The staff-only boundary, as a test rather than a paragraph.
//
// v1's single load-bearing scope decision is that students and parents are
// CONTACTS, never members of the school Space. It is not a preference. The
// deployed Firestore rule grants a Space member read of the Space's ENTIRE
// document subtree, and claiming an invite calls AddUserID(uid) — so inviting
// one parent would hand them every other child's records, from any browser
// console, whatever the UI chooses to render.
//
// The concrete risk is a faithful port: sneat-club, the blueprint this app is
// ported from, sets an inviteRole for PLAYERS and PARENTS, and its
// create-a-person path posts to contactus/create_member, which force-appends
// the platform `member` role to every contact it creates.
//
// So the boundary is asserted here, and it fails the build rather than review.
// ---------------------------------------------------------------------------
describe('staff-only boundary', () => {
  const LEARNER_ROLES = ['student', 'parent', 'pupil', 'guardian'];

  const allRoutes = (routes: readonly Route[]): Route[] =>
    routes.flatMap((r) => [r, ...allRoutes(r.children ?? [])]);

  it('no route offers an invite to a student or a parent', () => {
    for (const route of allRoutes(schoolusRoutes)) {
      const inviteRole = route.data?.['inviteRole'] as string | undefined;
      if (inviteRole === undefined) {
        continue;
      }
      expect(
        LEARNER_ROLES,
        `route "${route.path}" carries inviteRole="${inviteRole}" — inviting a learner ` +
          `appends their uid to space.userIDs and grants read of the whole school`,
      ).not.toContain(inviteRole);
    }
  });

  it('the only invite role in the whole route table is `teacher`', () => {
    const inviteRoles = allRoutes(schoolusRoutes)
      .map((r) => r.data?.['inviteRole'] as string | undefined)
      .filter((r): r is string => !!r);
    expect(inviteRoles.length).toBeGreaterThan(0);
    expect([...new Set(inviteRoles)]).toEqual(['teacher']);
  });

  it('creating a person calls create_contact and never create_member', () => {
    // Read the source rather than mocking the HTTP layer: the assertion is
    // about which endpoint this app is CAPABLE of calling on the learner path,
    // and a mock only proves what one code path did on one run.
    const source = newPersonSource as string;
    // Comments explain WHY create_member is forbidden, so strip them before
    // asserting the code itself is clean.
    const code = source
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('\n')
      .filter((line) => !line.trimStart().startsWith('//'))
      .join('\n');

    expect(code).toContain('createContact');
    expect(
      code,
      'the add-a-person flow must never call create_member: it force-appends ' +
        'the platform `member` role, which puts a learner on the invite path ' +
        'whose claim grants whole-school read',
    ).not.toContain('create_member');
    expect(code).not.toContain('createMember');
    expect(code).not.toContain('invitePersonToSpace');
  });
});

// ---------------------------------------------------------------------------
// The previous test binds exactly one file: new-person-page.component.ts. A
// second page that also creates a student or a parent — a bulk-import
// screen, a "convert enquiry to student" action, anything — would call
// create_member with zero test failures, because nothing named it.
//
// This binds every component `pages/**/*.component.ts` glob-loads instead of
// one hand-picked file, so a FUTURE component that calls create_member for a
// learner fails this suite the moment it exists, without anyone remembering
// to add it here.
//
// Honest about its reach: this covers every ROUTED page component (where
// schoolusRoutes' loadComponent factories point, per the "Adding a fourth
// slice… is a route entry, not a new component" convention in
// schoolus-routing.ts) — not every file in this library. A service or a
// non-page helper that called create_member would not be caught here; the
// single-file test above stays for that reason, as an existing, narrower
// belt alongside this suspenders.
// ---------------------------------------------------------------------------
describe('staff-only boundary binds every routed page component, not just one', () => {
  const stripComments = (source: string): string =>
    source
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('\n')
      .filter((line) => !line.trimStart().startsWith('//'))
      .join('\n');

  const files = Object.keys(routedPageSources);

  it('found more than one routed page component to check', () => {
    // If this ever returns 1, "binds every routed page component" above is
    // false and the glob pattern has drifted from where pages actually live.
    expect(files.length).toBeGreaterThan(1);
  });

  it.each(files)('%s never calls create_member for a learner', (file) => {
    const code = stripComments(routedPageSources[file]);
    expect(
      code,
      `${file} contains "create_member" — it force-appends the platform ` +
        '`member` role, which puts a learner on the invite path whose claim ' +
        'grants whole-school read',
    ).not.toContain('create_member');
    expect(code, `${file} contains "createMember"`).not.toContain('createMember');
    expect(
      code,
      `${file} contains "invitePersonToSpace" — sneat-club's create-a-person ` +
        'call, which posts to create_member',
    ).not.toContain('invitePersonToSpace');
  });
});

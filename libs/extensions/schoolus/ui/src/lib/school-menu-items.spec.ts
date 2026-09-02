import * as menuModule from './school-menu-items';
import { schoolMenuItems } from './school-menu-items';

describe('schoolMenuItems', () => {
  it('offers the five school surfaces, in order', () => {
    expect(schoolMenuItems.map((i) => i.path)).toEqual([
      'teachers',
      'students',
      'parents',
      'groups',
      'schedule',
    ]);
  });

  it('gives every item a title and an icon', () => {
    for (const item of schoolMenuItems) {
      expect(item.title, `path "${item.path}"`).toBeTruthy();
      expect(item.icon, `path "${item.path}"`).toBeTruthy();
    }
  });

  it('is one flat array with no child-space variant', () => {
    // sneat-club exports clubMenuItemsFor(isChildSpace) because a club's team
    // is a child SPACE and a team has no sub-teams. A school Group is not a
    // Space (decision 0002) — it is a tag on the school's own contacts — so
    // there is no child space to detect and nothing to hide. This asserts the
    // helper is not reintroduced by the next person to read the blueprint.
    const exported = menuModule as unknown as Record<string, unknown>;
    const exportedFunctions = Object.keys(exported).filter(
      (key) => typeof exported[key] === 'function',
    );
    expect(exportedFunctions).toEqual([]);
  });
});

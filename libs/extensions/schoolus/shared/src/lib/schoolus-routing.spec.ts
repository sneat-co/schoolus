import { schoolusRoutes } from './schoolus-routing';

describe('schoolusRoutes', () => {
  it('exposes the lists overview route', () => {
    expect(schoolusRoutes.some((r) => r.path === 'lists')).toBe(true);
  });

  it('exposes the list detail route with listType + listID params', () => {
    expect(
      schoolusRoutes.some((r) => r.path === 'list/:listType/:listID'),
    ).toBe(true);
  });

  it('lazy-loads every route via loadComponent', () => {
    for (const route of schoolusRoutes) {
      expect(typeof route.loadComponent).toBe('function');
    }
  });
});

// The public surface of @sneat/extension-schoolus-ui.
//
// The plan modules below are re-exported by NAME rather than with `export *`,
// and that is load-bearing: this package declares `sideEffects: false`, the app
// resolves it to SOURCE through a tsconfig path, and esbuild then drops a
// class reached only through an `export *` chain out of a side-effect-free
// module. The symptom is not a build error — the barrel still HAS the export
// name, its value is just `undefined`, so the component silently vanishes at
// run time (caught here by the app's own specs: `TypeError: Cannot read
// properties of undefined (reading 'ɵcmp')`). Naming the exports keeps the
// binding. Prefer the same shape for any component added to this barrel.

export { SchoolPlanPageComponent } from './lib/pages/plan/school-plan-page.component';
export {
  CHECKOUT_SITE,
  CheckoutService,
  type CheckoutConfig,
  type CheckoutPlanFacts,
  type CheckoutSession,
  type CheckoutSessionStatus,
} from './lib/plans/checkout.service';
// Catalogue fixtures: the two shapes /v0/checkout/config really answers in.
// Exported so the app's own wizard spec proves the wizard against the SAME
// fixtures the picker's spec uses, instead of a second copy that can drift.
export * from './lib/plans/plan-catalogue-fixtures';
export * from './lib/plans/plan-features';
export * from './lib/plans/plan-tiers';
export { SchoolPlanPickerComponent } from './lib/plans/school-plan-picker.component';
export * from './lib/school-menu-items';
export * from './lib/school-roles';
export * from './lib/schoolus-routing';
export * from './lib/services/schoolus-core-services.module';
export * from './lib/space-menu/schoolus-space-menu.component';

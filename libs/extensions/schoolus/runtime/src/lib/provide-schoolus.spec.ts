// SchoolusService is @Injectable()-decorated but this library ships partially
// AOT-compiled (no ngc pass in this test run), so resolving its factory falls
// back to the JIT compiler. Must be the FIRST import so the compiler is
// registered before SchoolusService is evaluated — see the identical note in
// schoolus-routing.spec.ts.
import '@angular/compiler';
import { SCHOOLUS_SERVICE } from '@sneat/extension-schoolus-contract';
import { SchoolusService } from './services';
import { provideSchoolus } from './provide-schoolus';

describe('provideSchoolus', () => {
  it('provides SchoolusService and binds it to SCHOOLUS_SERVICE', () => {
    const providers = provideSchoolus();
    expect(providers).toContain(SchoolusService);
    expect(providers).toContainEqual({
      provide: SCHOOLUS_SERVICE,
      useExisting: SchoolusService,
    });
  });
});

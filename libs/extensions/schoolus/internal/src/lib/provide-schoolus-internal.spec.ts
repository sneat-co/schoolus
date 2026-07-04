import { SCHOOLUS_SERVICE } from '@sneat/extension-schoolus-contract';
import { ListService } from './services';
import { provideSchoolusInternal } from './provide-schoolus-internal';

describe('provideSchoolusInternal', () => {
  it('provides ListService and binds it to SCHOOLUS_SERVICE', () => {
    const providers = provideSchoolusInternal();
    expect(providers).toContain(ListService);
    expect(providers).toContainEqual({
      provide: SCHOOLUS_SERVICE,
      useExisting: ListService,
    });
  });
});

import { NgModule } from '@angular/core';
import {
  ISchoolusAppStateService,
  SchoolusAppStateService,
} from './schoolus-app-state.service';

// Provides the template UI-state service. The concrete ListService is no longer
// provided here — it is bound to the SCHOOLUS_SERVICE contract token by
// provideSchoolusInternal() at app bootstrap (the app is the composition root).
@NgModule({
  providers: [
    {
      provide: ISchoolusAppStateService,
      useClass: SchoolusAppStateService,
    },
  ],
})
export class SchoolusCoreServicesModule {}

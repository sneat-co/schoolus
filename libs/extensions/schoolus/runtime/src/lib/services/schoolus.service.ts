import { Injectable, inject } from '@angular/core';
import { SneatApiService } from '@sneat/api';
import { IRecord } from '@sneat/data';
import { Observable } from 'rxjs';
import {
  IAttendanceRecordDbo,
  ICreateClassRequest,
  IEnrolmentDbo,
  IEnrolStudentRequest,
  IGradeDbo,
  IMarkAttendanceRequest,
  IRecordGradeRequest,
  ISchoolClassContext,
  ISchoolusService,
  schoolusExtPath,
} from '@sneat/extension-schoolus-contract';

// SchoolusService is the concrete implementation of the ISchoolusService
// contract. It is a thin orchestrator that forwards each command to the
// schoolus backend via SneatApiService and returns the typed response.
// It is bound to the SCHOOLUS_SERVICE token by provideSchoolus().
//
// `Omit<…, 'getTimetable'>`: getTimetable() called
// `GET /v0/schoolus/timetable`, a route `api4schoolus/routes.go` has never
// registered — it 404s in production and always has. It is DELETED rather than
// stubbed: an extension backend is never mocked, and the schedule surface reads
// Calendarius instead (school-schedule#REQ:remove-dead-timetable).
//
// The member still stands in the PUBLISHED contract, so dropping it from the
// interface here is what removes it from the consumed surface. Removing it from
// the contract itself needs a `@sneat/extension-schoolus-contract` release,
// which lives in another repo; until that lands this Omit is the honest
// spelling of "this app does not implement that, on purpose".
@Injectable()
export class SchoolusService
  implements Omit<ISchoolusService, 'getTimetable'>
{
  private readonly sneatApiService = inject(SneatApiService);

  public createClass(
    request: ICreateClassRequest,
  ): Observable<ISchoolClassContext> {
    return this.sneatApiService.post<ISchoolClassContext>(
      `${schoolusExtPath}/create_class`,
      request,
    );
  }

  public enrolStudent(
    request: IEnrolStudentRequest,
  ): Observable<IRecord<IEnrolmentDbo>> {
    return this.sneatApiService.post<IRecord<IEnrolmentDbo>>(
      `${schoolusExtPath}/enrol_student`,
      request,
    );
  }

  public markAttendance(
    request: IMarkAttendanceRequest,
  ): Observable<IRecord<IAttendanceRecordDbo>> {
    return this.sneatApiService.post<IRecord<IAttendanceRecordDbo>>(
      `${schoolusExtPath}/mark_attendance`,
      request,
    );
  }

  public recordGrade(
    request: IRecordGradeRequest,
  ): Observable<IRecord<IGradeDbo>> {
    return this.sneatApiService.post<IRecord<IGradeDbo>>(
      `${schoolusExtPath}/record_grade`,
      request,
    );
  }
}

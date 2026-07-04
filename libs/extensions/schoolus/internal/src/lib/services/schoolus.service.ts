import { Injectable, inject } from '@angular/core';
import { SneatApiService } from '@sneat/api';
import { IRecord } from '@sneat/data';
import { ISpaceContext } from '@sneat/space-models';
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
  ITimetableEntry,
  schoolusExtPath,
} from '@sneat/extension-schoolus-contract';

// SchoolusService is the concrete implementation of the ISchoolusService
// contract. It is a thin orchestrator that forwards each command to the
// schoolus backend via SneatApiService and returns the typed response.
// It is bound to the SCHOOLUS_SERVICE token by provideSchoolusInternal().
@Injectable()
export class SchoolusService implements ISchoolusService {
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

  public getTimetable(
    space: ISpaceContext,
    classID: string,
  ): Observable<ITimetableEntry[]> {
    return this.sneatApiService.get<ITimetableEntry[]>(
      `${schoolusExtPath}/timetable?space=${space.id}&classID=${classID}`,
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

import { IWithCreated, IWithSpaceIDs } from '@sneat/dto';

export type EnrolmentStatus = 'active' | 'withdrawn' | 'graduated';

// IEnrolmentDbo is the join record linking a student (referenced by contact ID)
// to a class within an academic year/term. It is the anchor that attendance and
// grade records point to.
export interface IEnrolmentDbo extends IWithSpaceIDs, IWithCreated {
  readonly studentContactID: string;
  readonly classID: string;
  academicYearID: string;
  termID?: string;
  status: EnrolmentStatus;
  role: 'student';
  enrolledDate?: string; // ISO date (YYYY-MM-DD)
}

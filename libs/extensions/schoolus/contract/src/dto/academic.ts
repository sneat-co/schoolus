import { IWithCreated, IWithSpaceIDs } from '@sneat/dto';

// ISubject is a taught subject, e.g. 'Mathematics' or 'Piano'.
export interface ISubject {
  readonly id: string;
  title: string;
  code?: string;
}

// ICourse is a structured programme of study within a subject.
export interface ICourse {
  readonly id: string;
  title: string;
  subjectID?: string;
  description?: string;
}

// ITerm is a dated period within an academic year.
export interface ITerm {
  readonly id: string;
  title: string;
  readonly startDate: string; // ISO date (YYYY-MM-DD)
  readonly endDate: string; // ISO date (YYYY-MM-DD)
}

// IAcademicYear groups the terms taught in a single year.
export interface IAcademicYear {
  readonly id: string;
  title: string;
  readonly startDate?: string; // ISO date (YYYY-MM-DD)
  readonly endDate?: string; // ISO date (YYYY-MM-DD)
  terms?: ITerm[];
  termIDs?: string[];
}

export type SchoolClassStatus = 'active' | 'archived';

// ISchoolClassDbo is a class: a taught cohort tied to a subject/course and an
// academic year, taught by one or more teachers referenced by contact ID.
export interface ISchoolClassDbo extends IWithSpaceIDs, IWithCreated {
  title: string;
  subjectID?: string;
  courseID?: string;
  academicYearID: string;
  termID?: string;
  teacherContactIDs: string[];
  classroomID?: string;
  homeroom?: boolean;
  status?: SchoolClassStatus;
}

// IGroup is an ad-hoc cohort of student enrolments.
export interface IGroup {
  readonly id: string;
  title: string;
  enrolmentIDs: string[];
}

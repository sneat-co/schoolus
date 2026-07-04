import { IWithCreated, IWithSpaceIDs } from '@sneat/dto';

// IHomework is work set for a class, optionally graded via an assessment.
export interface IHomework {
  readonly id: string;
  title: string;
  classID: string;
  readonly dueDate: string; // ISO date (YYYY-MM-DD)
  assessmentID?: string;
  description?: string;
}

// IAssignment is an alias of IHomework kept for domain-friendly naming.
export type IAssignment = IHomework;

export type AssessmentKind = 'test' | 'assignment' | 'observation';

// IAssessment is a gradeable item against a class or subject.
export interface IAssessment {
  readonly id: string;
  title: string;
  classID?: string;
  subjectID?: string;
  kind: AssessmentKind;
  maxScore?: number;
  scale?: string;
}

// IGradeDbo records a graded result of an enrolment against an assessment.
export interface IGradeDbo extends IWithSpaceIDs, IWithCreated {
  readonly assessmentID: string;
  readonly enrolmentID: string;
  value: string | number;
  scale?: string;
  gradedByContactID: string;
  readonly ts: number; // epoch milliseconds when graded
}

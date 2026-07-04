import { IWithCreated, IWithSpaceIDs } from '@sneat/dto';

// SchoolType classifies the kind of school a space represents.
export type SchoolType =
  | 'language'
  | 'music'
  | 'tutoring'
  | 'primary'
  | 'secondary'
  | 'international'
  | 'dance'
  | 'driving'
  | 'sports'
  | 'training';

// ISchoolProfileDbo is the space-level record describing a school.
export interface ISchoolProfileDbo extends IWithSpaceIDs, IWithCreated {
  readonly schoolType: SchoolType;
  title: string;
  timezone: string; // IANA timezone, e.g. 'Europe/London'
  currentAcademicYearID?: string;
  academicYearIDs?: string[];
  campuses?: ICampus[];
}

// ICampus is a light location record for a physical site of the school.
export interface ICampus {
  readonly id: string;
  title: string;
  address?: string;
  buildings?: IBuilding[];
}

// IBuilding is a light location record for a building on a campus.
export interface IBuilding {
  readonly id: string;
  title: string;
  campusID?: string;
}

// IClassroom is a light location record for a teaching room. It may reference
// an asset space / asset records owned by the assetus extension.
export interface IClassroom {
  readonly id: string;
  title: string;
  buildingID?: string;
  capacity?: number;
  assetSpaceRef?: string;
  assetIDs?: string[];
}

// schoolusExtensionID is the stable identifier of the schoolus extension.
export const schoolusExtensionID = 'schoolus';

// schoolusExtPath is the Firestore path segment under which schoolus documents
// are stored within a space.
export const schoolusExtPath = 'schoolus';

// schoolusDefaultAcademicYearID is the implicit single academic year used by the
// MVP before multi-year/term management ships. Classes and enrolments created in
// the MVP reference this id so the graph stays consistent; a later academic-year
// feature can migrate these onto real, dated IAcademicYear records.
export const schoolusDefaultAcademicYearID = 'default';

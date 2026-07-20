package dal4schoolus

import (
	"github.com/dal-go/dalgo/dal"
	"github.com/dal-go/dalgo/record"
	"github.com/sneat-co/schoolus/backend/const4schoolus"
	"github.com/sneat-co/schoolus/backend/dbo4schoolus"
	"github.com/sneat-co/sneat-core-modules/spaceus/dbo4spaceus"
	"github.com/sneat-co/sneat-go-core/coretypes"
)

// itemKey builds the Firestore key for an item in a schoolus collection. An empty
// id yields an incomplete key (Firestore auto-assigns the id on Insert).
func itemKey(spaceID coretypes.SpaceID, collection, id string) *dal.Key {
	if id == "" {
		return dbo4spaceus.NewSpaceModuleItemIncompleteKey[string](spaceID, const4schoolus.ExtensionID, collection)
	}
	return dbo4spaceus.NewSpaceModuleItemKey(spaceID, const4schoolus.ExtensionID, collection, id)
}

// ClassEntry is a class record with its id and key.
type ClassEntry = record.DataWithID[string, *dbo4schoolus.ClassDbo]

// NewClassEntry builds a class entry; pass id="" for an auto-generated id.
func NewClassEntry(spaceID coretypes.SpaceID, id string, data *dbo4schoolus.ClassDbo) ClassEntry {
	key := itemKey(spaceID, const4schoolus.ClassesCollection, id)
	return record.NewDataWithID(id, key, data)
}

// EnrolmentEntry is an enrolment record with its id and key.
type EnrolmentEntry = record.DataWithID[string, *dbo4schoolus.EnrolmentDbo]

// NewEnrolmentEntry builds an enrolment entry; pass id="" for an auto-generated id.
func NewEnrolmentEntry(spaceID coretypes.SpaceID, id string, data *dbo4schoolus.EnrolmentDbo) EnrolmentEntry {
	key := itemKey(spaceID, const4schoolus.EnrolmentsCollection, id)
	return record.NewDataWithID(id, key, data)
}

// AttendanceEntry is an attendance record with its id and key.
type AttendanceEntry = record.DataWithID[string, *dbo4schoolus.AttendanceDbo]

// NewAttendanceEntry builds an attendance entry. Attendance uses a deterministic
// id (lessonID__enrolmentID) so re-marking upserts the same record.
func NewAttendanceEntry(spaceID coretypes.SpaceID, id string, data *dbo4schoolus.AttendanceDbo) AttendanceEntry {
	key := itemKey(spaceID, const4schoolus.AttendanceCollection, id)
	return record.NewDataWithID(id, key, data)
}

// GradeEntry is a grade record with its id and key.
type GradeEntry = record.DataWithID[string, *dbo4schoolus.GradeDbo]

// NewGradeEntry builds a grade entry; pass id="" for an auto-generated id.
func NewGradeEntry(spaceID coretypes.SpaceID, id string, data *dbo4schoolus.GradeDbo) GradeEntry {
	key := itemKey(spaceID, const4schoolus.GradesCollection, id)
	return record.NewDataWithID(id, key, data)
}

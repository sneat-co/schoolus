package facade4schoolus

import (
	"testing"

	"github.com/sneat-co/schoolus/backend/dbo4schoolus"
	"github.com/sneat-co/sneat-core-modules/spaceus/dto4spaceus"
)

func TestRequestsValidate(t *testing.T) {
	tests := []struct {
		name     string
		validate func() error
		wantErr  bool
	}{
		{"create class valid", func() error {
			return CreateClassRequest{SpaceRequest: spaceRequest(), Title: "Beginners", AcademicYearID: "2026"}.Validate()
		}, false},
		{"create class needs space", func() error { return CreateClassRequest{Title: "Beginners", AcademicYearID: "2026"}.Validate() }, true},
		{"create class trims title", func() error {
			return CreateClassRequest{SpaceRequest: spaceRequest(), Title: " ", AcademicYearID: "2026"}.Validate()
		}, true},
		{"enrol student valid", func() error {
			return EnrolStudentRequest{SpaceRequest: spaceRequest(), StudentContactID: "contact1", ClassID: "class1", AcademicYearID: "2026"}.Validate()
		}, false},
		{"enrol student needs class", func() error {
			return EnrolStudentRequest{SpaceRequest: spaceRequest(), StudentContactID: "contact1", AcademicYearID: "2026"}.Validate()
		}, true},
		{"mark attendance valid", func() error {
			return MarkAttendanceRequest{SpaceRequest: spaceRequest(), LessonID: "lesson1", EnrolmentID: "enrolment1", Status: dbo4schoolus.AttendancePresent}.Validate()
		}, false},
		{"mark attendance rejects status", func() error {
			return MarkAttendanceRequest{SpaceRequest: spaceRequest(), LessonID: "lesson1", EnrolmentID: "enrolment1", Status: "maybe"}.Validate()
		}, true},
		{"record grade accepts numeric zero", func() error {
			return RecordGradeRequest{SpaceRequest: spaceRequest(), AssessmentID: "assessment1", EnrolmentID: "enrolment1", Value: 0}.Validate()
		}, false},
		{"record grade needs value", func() error {
			return RecordGradeRequest{SpaceRequest: spaceRequest(), AssessmentID: "assessment1", EnrolmentID: "enrolment1"}.Validate()
		}, true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.validate(); (err != nil) != tt.wantErr {
				t.Fatalf("Validate() error = %v, wantErr %v", err, tt.wantErr)
			}
		})
	}
}

func spaceRequest() dto4spaceus.SpaceRequest {
	return dto4spaceus.NewSpaceRequest("space1")
}

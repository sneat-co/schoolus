package dbo4schoolus

import (
	"testing"
	"time"

	"github.com/sneat-co/sneat-go-core/models/dbmodels"
)

func TestDomainDboValidate(t *testing.T) {
	tests := []struct {
		name     string
		validate func() error
		wantErr  bool
	}{
		{"class valid", func() error { v := validClassDbo(); return v.Validate() }, false},
		{"class requires title", func() error { v := validClassDbo(); v.Title = " \t"; return v.Validate() }, true},
		{"class requires academic year", func() error { v := validClassDbo(); v.AcademicYearID = ""; return v.Validate() }, true},
		{"class rejects status", func() error { v := validClassDbo(); v.Status = "pending"; return v.Validate() }, true},
		{"class invalid space IDs", func() error { v := validClassDbo(); v.WithSpaceIDs = dbmodels.WithSpaceIDs{}; return v.Validate() }, true},
		{"class invalid created fields", func() error { v := validClassDbo(); v.SetCreatedBy(""); return v.Validate() }, true},
		{"enrolment valid", func() error { v := validEnrolmentDbo(); return v.Validate() }, false},
		{"enrolment requires student contact", func() error { v := validEnrolmentDbo(); v.StudentContactID = ""; return v.Validate() }, true},
		{"enrolment requires class", func() error { v := validEnrolmentDbo(); v.ClassID = ""; return v.Validate() }, true},
		{"enrolment requires academic year", func() error { v := validEnrolmentDbo(); v.AcademicYearID = ""; return v.Validate() }, true},
		{"enrolment requires status", func() error { v := validEnrolmentDbo(); v.Status = ""; return v.Validate() }, true},
		{"enrolment rejects status", func() error { v := validEnrolmentDbo(); v.Status = "pending"; return v.Validate() }, true},
		{"enrolment invalid space IDs", func() error { v := validEnrolmentDbo(); v.WithSpaceIDs = dbmodels.WithSpaceIDs{}; return v.Validate() }, true},
		{"enrolment invalid created fields", func() error { v := validEnrolmentDbo(); v.SetCreatedBy(""); return v.Validate() }, true},
		{"attendance valid", func() error { v := validAttendanceDbo(); return v.Validate() }, false},
		{"attendance requires lesson", func() error { v := validAttendanceDbo(); v.LessonID = ""; return v.Validate() }, true},
		{"attendance requires enrolment", func() error { v := validAttendanceDbo(); v.EnrolmentID = ""; return v.Validate() }, true},
		{"attendance requires status", func() error { v := validAttendanceDbo(); v.Status = ""; return v.Validate() }, true},
		{"attendance rejects status", func() error { v := validAttendanceDbo(); v.Status = "unknown"; return v.Validate() }, true},
		{"attendance invalid space IDs", func() error { v := validAttendanceDbo(); v.WithSpaceIDs = dbmodels.WithSpaceIDs{}; return v.Validate() }, true},
		{"attendance invalid created fields", func() error { v := validAttendanceDbo(); v.SetCreatedBy(""); return v.Validate() }, true},
		{"grade valid numeric zero", func() error { v := validGradeDbo(); v.Value = 0; return v.Validate() }, false},
		{"grade requires assessment", func() error { v := validGradeDbo(); v.AssessmentID = ""; return v.Validate() }, true},
		{"grade requires enrolment", func() error { v := validGradeDbo(); v.EnrolmentID = ""; return v.Validate() }, true},
		{"grade requires value", func() error { v := validGradeDbo(); v.Value = nil; return v.Validate() }, true},
		{"grade invalid space IDs", func() error { v := validGradeDbo(); v.WithSpaceIDs = dbmodels.WithSpaceIDs{}; return v.Validate() }, true},
		{"grade invalid created fields", func() error { v := validGradeDbo(); v.SetCreatedBy(""); return v.Validate() }, true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.validate(); (err != nil) != tt.wantErr {
				t.Fatalf("Validate() error = %v, wantErr %v", err, tt.wantErr)
			}
		})
	}
}

func TestSchoolusSpaceDboValidate(t *testing.T) {
	tests := []struct {
		name  string
		value SchoolusSpaceDbo
		want  bool
	}{
		{"empty aggregate", SchoolusSpaceDbo{}, false},
		{"valid class brief", SchoolusSpaceDbo{Classes: map[string]*ClassBrief{"class-1": {Title: "Beginners"}}}, false},
		{"nil class brief", SchoolusSpaceDbo{Classes: map[string]*ClassBrief{"class-1": nil}}, true},
		{"blank class brief title", SchoolusSpaceDbo{Classes: map[string]*ClassBrief{"class-1": {Title: " "}}}, true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.value.Validate(); (err != nil) != tt.want {
				t.Fatalf("Validate() error = %v, wantErr %v", err, tt.want)
			}
		})
	}
}

func validClassDbo() ClassDbo {
	v := ClassDbo{
		WithSpaceIDs:   dbmodels.WithSingleSpaceID("space-1"),
		Title:          "Beginners",
		AcademicYearID: "2026",
		Status:         ClassStatusActive,
	}
	v.SetCreatedAt(time.Now())
	v.SetCreatedBy("user-1")
	return v
}

func validEnrolmentDbo() EnrolmentDbo {
	v := EnrolmentDbo{
		WithSpaceIDs:     dbmodels.WithSingleSpaceID("space-1"),
		StudentContactID: "contact-1",
		ClassID:          "class-1",
		AcademicYearID:   "2026",
		Status:           EnrolmentStatusActive,
		Role:             "student",
	}
	v.SetCreatedAt(time.Now())
	v.SetCreatedBy("user-1")
	return v
}

func validAttendanceDbo() AttendanceDbo {
	v := AttendanceDbo{
		WithSpaceIDs: dbmodels.WithSingleSpaceID("space-1"),
		LessonID:     "lesson-1",
		EnrolmentID:  "enrolment-1",
		Status:       AttendancePresent,
	}
	v.SetCreatedAt(time.Now())
	v.SetCreatedBy("user-1")
	return v
}

func validGradeDbo() GradeDbo {
	v := GradeDbo{
		WithSpaceIDs: dbmodels.WithSingleSpaceID("space-1"),
		AssessmentID: "assessment-1",
		EnrolmentID:  "enrolment-1",
		Value:        "A",
	}
	v.SetCreatedAt(time.Now())
	v.SetCreatedBy("user-1")
	return v
}

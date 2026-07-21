package dbo4schoolus

import (
	"strings"

	"github.com/sneat-co/sneat-go-core/models/dbmodels"
	"github.com/strongo/strongoapp/with"
	"github.com/strongo/validation"
)

const (
	ClassStatusActive   = "active"
	ClassStatusArchived = "archived"
)

// ClassDbo is a school class: a taught cohort tied to a subject/course and an
// academic year, taught by teachers referenced by contact ID. Field names match
// the frontend ISchoolClassDbo so documents round-trip with the app's reads.
type ClassDbo struct {
	dbmodels.WithSpaceIDs
	with.CreatedFields
	Title             string   `json:"title" firestore:"title"`
	SubjectID         string   `json:"subjectID,omitempty" firestore:"subjectID,omitempty"`
	CourseID          string   `json:"courseID,omitempty" firestore:"courseID,omitempty"`
	AcademicYearID    string   `json:"academicYearID" firestore:"academicYearID"`
	TermID            string   `json:"termID,omitempty" firestore:"termID,omitempty"`
	TeacherContactIDs []string `json:"teacherContactIDs" firestore:"teacherContactIDs"`
	ClassroomID       string   `json:"classroomID,omitempty" firestore:"classroomID,omitempty"`
	Homeroom          bool     `json:"homeroom,omitempty" firestore:"homeroom,omitempty"`
	Status            string   `json:"status,omitempty" firestore:"status,omitempty"`
}

// Validate returns error if not valid.
func (v *ClassDbo) Validate() error {
	if strings.TrimSpace(v.Title) == "" {
		return validation.NewErrRecordIsMissingRequiredField("title")
	}
	if strings.TrimSpace(v.AcademicYearID) == "" {
		return validation.NewErrRecordIsMissingRequiredField("academicYearID")
	}
	if v.Status != "" && v.Status != ClassStatusActive && v.Status != ClassStatusArchived {
		return validation.NewErrBadRecordFieldValue("status", "unexpected value: "+v.Status)
	}
	if err := v.WithSpaceIDs.Validate(); err != nil {
		return err
	}
	if err := v.CreatedFields.Validate(); err != nil {
		return err
	}
	return nil
}

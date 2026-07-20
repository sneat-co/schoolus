package dbo4schoolus

import (
	"strings"

	"github.com/strongo/validation"
)

// ClassBrief is the lightweight class summary held in the space-module aggregate
// doc (/spaces/{id}/ext/schoolus) for quick listing without reading every class.
type ClassBrief struct {
	Title          string `json:"title" firestore:"title"`
	SubjectID      string `json:"subjectID,omitempty" firestore:"subjectID,omitempty"`
	AcademicYearID string `json:"academicYearID,omitempty" firestore:"academicYearID,omitempty"`
	Status         string `json:"status,omitempty" firestore:"status,omitempty"`
}

// Validate returns error if not valid.
func (v ClassBrief) Validate() error {
	if strings.TrimSpace(v.Title) == "" {
		return validation.NewErrRecordIsMissingRequiredField("title")
	}
	return nil
}

// SchoolusSpaceDbo is the schoolus module's per-space aggregate document. It
// holds class briefs; enrolment/attendance/grade records are not briefed here.
type SchoolusSpaceDbo struct {
	Classes map[string]*ClassBrief `json:"classes,omitempty" firestore:"classes,omitempty"`
}

// Validate returns error if not valid. An empty aggregate is valid.
func (v *SchoolusSpaceDbo) Validate() error {
	for id, brief := range v.Classes {
		if brief == nil {
			return validation.NewErrBadRecordFieldValue("classes["+id+"]", "nil brief")
		}
		if err := brief.Validate(); err != nil {
			return validation.NewErrBadRecordFieldValue("classes["+id+"]", err.Error())
		}
	}
	return nil
}

package api4schoolus

import (
	"net/http"

	"github.com/sneat-co/sneat-go-core/extension"
)

// RegisterHttpRoutes registers schoolus (School Portal) HTTP routes.
func RegisterHttpRoutes(handle extension.HTTPHandleFunc) {
	handle(http.MethodPost, "/v0/schoolus/create_class", httpPostCreateClass)
	handle(http.MethodPost, "/v0/schoolus/enrol_student", httpPostEnrolStudent)
	handle(http.MethodPost, "/v0/schoolus/mark_attendance", httpPostMarkAttendance)
	handle(http.MethodPost, "/v0/schoolus/record_grade", httpPostRecordGrade)
}

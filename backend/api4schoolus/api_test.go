package api4schoolus

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/sneat-co/schoolus/backend/dbo4schoolus"
	"github.com/sneat-co/schoolus/backend/facade4schoolus"
	"github.com/sneat-co/sneat-go-core/apicore/verify"
	"github.com/sneat-co/sneat-go-core/facade"
)

func TestRegisterHttpRoutes(t *testing.T) {
	routes := make(map[string]http.HandlerFunc)
	RegisterHttpRoutes(func(method, path string, handler http.HandlerFunc) {
		routes[method+" "+path] = handler
	})
	expected := []string{
		"POST /v0/schoolus/create_class",
		"POST /v0/schoolus/enrol_student",
		"POST /v0/schoolus/mark_attendance",
		"POST /v0/schoolus/record_grade",
	}
	for _, exp := range expected {
		if _, ok := routes[exp]; !ok {
			t.Errorf("missing route %s", exp)
		}
	}
}

func TestHttpPostCreateClass(t *testing.T) {
	origVerify := verifyAuthenticatedRequestAndDecodeBody
	origCreate := createClass
	defer func() {
		verifyAuthenticatedRequestAndDecodeBody = origVerify
		createClass = origCreate
	}()

	userCtx := facade.NewContextWithUserID(context.Background(), "user1")

	t.Run("verify_error", func(t *testing.T) {
		verifyAuthenticatedRequestAndDecodeBody = func(w http.ResponseWriter, r *http.Request, options verify.RequestOptions, request facade.Request) (facade.ContextWithUser, error) {
			return nil, errors.New("auth_error")
		}
		w := httptest.NewRecorder()
		r := httptest.NewRequest(http.MethodPost, "/v0/schoolus/create_class", nil)
		httpPostCreateClass(w, r)
	})

	t.Run("facade_error", func(t *testing.T) {
		verifyAuthenticatedRequestAndDecodeBody = func(w http.ResponseWriter, r *http.Request, options verify.RequestOptions, request facade.Request) (facade.ContextWithUser, error) {
			return userCtx, nil
		}
		createClass = func(ctx facade.ContextWithUser, req facade4schoolus.CreateClassRequest) (facade4schoolus.CreateClassResponse, error) {
			return facade4schoolus.CreateClassResponse{}, errors.New("facade_error")
		}
		w := httptest.NewRecorder()
		r := httptest.NewRequest(http.MethodPost, "/v0/schoolus/create_class", nil)
		httpPostCreateClass(w, r)
		if w.Code == http.StatusCreated {
			t.Fatalf("expected error status, got %d", w.Code)
		}
	})

	t.Run("success", func(t *testing.T) {
		verifyAuthenticatedRequestAndDecodeBody = func(w http.ResponseWriter, r *http.Request, options verify.RequestOptions, request facade.Request) (facade.ContextWithUser, error) {
			return userCtx, nil
		}
		createClass = func(ctx facade.ContextWithUser, req facade4schoolus.CreateClassRequest) (facade4schoolus.CreateClassResponse, error) {
			return facade4schoolus.CreateClassResponse{ID: "class1", Dbo: &dbo4schoolus.ClassDbo{Title: "Math"}}, nil
		}
		w := httptest.NewRecorder()
		r := httptest.NewRequest(http.MethodPost, "/v0/schoolus/create_class", nil)
		httpPostCreateClass(w, r)
		if w.Code != http.StatusCreated {
			t.Fatalf("expected 201 Created, got %d", w.Code)
		}
	})
}

func TestHttpPostEnrolStudent(t *testing.T) {
	origVerify := verifyAuthenticatedRequestAndDecodeBody
	origEnrol := enrolStudent
	defer func() {
		verifyAuthenticatedRequestAndDecodeBody = origVerify
		enrolStudent = origEnrol
	}()

	userCtx := facade.NewContextWithUserID(context.Background(), "user1")

	t.Run("verify_error", func(t *testing.T) {
		verifyAuthenticatedRequestAndDecodeBody = func(w http.ResponseWriter, r *http.Request, options verify.RequestOptions, request facade.Request) (facade.ContextWithUser, error) {
			return nil, errors.New("auth_error")
		}
		w := httptest.NewRecorder()
		r := httptest.NewRequest(http.MethodPost, "/v0/schoolus/enrol_student", nil)
		httpPostEnrolStudent(w, r)
	})

	t.Run("facade_error", func(t *testing.T) {
		verifyAuthenticatedRequestAndDecodeBody = func(w http.ResponseWriter, r *http.Request, options verify.RequestOptions, request facade.Request) (facade.ContextWithUser, error) {
			return userCtx, nil
		}
		enrolStudent = func(ctx facade.ContextWithUser, req facade4schoolus.EnrolStudentRequest) (facade4schoolus.EnrolStudentResponse, error) {
			return facade4schoolus.EnrolStudentResponse{}, errors.New("facade_error")
		}
		w := httptest.NewRecorder()
		r := httptest.NewRequest(http.MethodPost, "/v0/schoolus/enrol_student", nil)
		httpPostEnrolStudent(w, r)
		if w.Code == http.StatusCreated {
			t.Fatalf("expected error status, got %d", w.Code)
		}
	})

	t.Run("success", func(t *testing.T) {
		verifyAuthenticatedRequestAndDecodeBody = func(w http.ResponseWriter, r *http.Request, options verify.RequestOptions, request facade.Request) (facade.ContextWithUser, error) {
			return userCtx, nil
		}
		enrolStudent = func(ctx facade.ContextWithUser, req facade4schoolus.EnrolStudentRequest) (facade4schoolus.EnrolStudentResponse, error) {
			return facade4schoolus.EnrolStudentResponse{ID: "enrolment1", Dbo: &dbo4schoolus.EnrolmentDbo{Status: dbo4schoolus.EnrolmentStatusActive}}, nil
		}
		w := httptest.NewRecorder()
		r := httptest.NewRequest(http.MethodPost, "/v0/schoolus/enrol_student", nil)
		httpPostEnrolStudent(w, r)
		if w.Code != http.StatusCreated {
			t.Fatalf("expected 201 Created, got %d", w.Code)
		}
	})
}

func TestHttpPostMarkAttendance(t *testing.T) {
	origVerify := verifyAuthenticatedRequestAndDecodeBody
	origMark := markAttendance
	defer func() {
		verifyAuthenticatedRequestAndDecodeBody = origVerify
		markAttendance = origMark
	}()

	userCtx := facade.NewContextWithUserID(context.Background(), "user1")

	t.Run("verify_error", func(t *testing.T) {
		verifyAuthenticatedRequestAndDecodeBody = func(w http.ResponseWriter, r *http.Request, options verify.RequestOptions, request facade.Request) (facade.ContextWithUser, error) {
			return nil, errors.New("auth_error")
		}
		w := httptest.NewRecorder()
		r := httptest.NewRequest(http.MethodPost, "/v0/schoolus/mark_attendance", nil)
		httpPostMarkAttendance(w, r)
	})

	t.Run("facade_error", func(t *testing.T) {
		verifyAuthenticatedRequestAndDecodeBody = func(w http.ResponseWriter, r *http.Request, options verify.RequestOptions, request facade.Request) (facade.ContextWithUser, error) {
			return userCtx, nil
		}
		markAttendance = func(ctx facade.ContextWithUser, req facade4schoolus.MarkAttendanceRequest) (facade4schoolus.MarkAttendanceResponse, error) {
			return facade4schoolus.MarkAttendanceResponse{}, errors.New("facade_error")
		}
		w := httptest.NewRecorder()
		r := httptest.NewRequest(http.MethodPost, "/v0/schoolus/mark_attendance", nil)
		httpPostMarkAttendance(w, r)
		if w.Code == http.StatusCreated {
			t.Fatalf("expected error status, got %d", w.Code)
		}
	})

	t.Run("success", func(t *testing.T) {
		verifyAuthenticatedRequestAndDecodeBody = func(w http.ResponseWriter, r *http.Request, options verify.RequestOptions, request facade.Request) (facade.ContextWithUser, error) {
			return userCtx, nil
		}
		markAttendance = func(ctx facade.ContextWithUser, req facade4schoolus.MarkAttendanceRequest) (facade4schoolus.MarkAttendanceResponse, error) {
			return facade4schoolus.MarkAttendanceResponse{ID: "att1", Dbo: &dbo4schoolus.AttendanceDbo{Status: dbo4schoolus.AttendancePresent}}, nil
		}
		w := httptest.NewRecorder()
		r := httptest.NewRequest(http.MethodPost, "/v0/schoolus/mark_attendance", nil)
		httpPostMarkAttendance(w, r)
		if w.Code != http.StatusOK {
			t.Fatalf("expected 200 OK, got %d", w.Code)
		}
	})
}

func TestHttpPostRecordGrade(t *testing.T) {
	origVerify := verifyAuthenticatedRequestAndDecodeBody
	origRecord := recordGrade
	defer func() {
		verifyAuthenticatedRequestAndDecodeBody = origVerify
		recordGrade = origRecord
	}()

	userCtx := facade.NewContextWithUserID(context.Background(), "user1")

	t.Run("verify_error", func(t *testing.T) {
		verifyAuthenticatedRequestAndDecodeBody = func(w http.ResponseWriter, r *http.Request, options verify.RequestOptions, request facade.Request) (facade.ContextWithUser, error) {
			return nil, errors.New("auth_error")
		}
		w := httptest.NewRecorder()
		r := httptest.NewRequest(http.MethodPost, "/v0/schoolus/record_grade", nil)
		httpPostRecordGrade(w, r)
	})

	t.Run("facade_error", func(t *testing.T) {
		verifyAuthenticatedRequestAndDecodeBody = func(w http.ResponseWriter, r *http.Request, options verify.RequestOptions, request facade.Request) (facade.ContextWithUser, error) {
			return userCtx, nil
		}
		recordGrade = func(ctx facade.ContextWithUser, req facade4schoolus.RecordGradeRequest) (facade4schoolus.RecordGradeResponse, error) {
			return facade4schoolus.RecordGradeResponse{}, errors.New("facade_error")
		}
		w := httptest.NewRecorder()
		r := httptest.NewRequest(http.MethodPost, "/v0/schoolus/record_grade", nil)
		httpPostRecordGrade(w, r)
		if w.Code == http.StatusCreated {
			t.Fatalf("expected error status, got %d", w.Code)
		}
	})

	t.Run("success", func(t *testing.T) {
		verifyAuthenticatedRequestAndDecodeBody = func(w http.ResponseWriter, r *http.Request, options verify.RequestOptions, request facade.Request) (facade.ContextWithUser, error) {
			return userCtx, nil
		}
		recordGrade = func(ctx facade.ContextWithUser, req facade4schoolus.RecordGradeRequest) (facade4schoolus.RecordGradeResponse, error) {
			return facade4schoolus.RecordGradeResponse{ID: "grade1", Dbo: &dbo4schoolus.GradeDbo{Value: 100}}, nil
		}
		w := httptest.NewRecorder()
		r := httptest.NewRequest(http.MethodPost, "/v0/schoolus/record_grade", nil)
		httpPostRecordGrade(w, r)
		if w.Code != http.StatusCreated {
			t.Fatalf("expected 201 Created, got %d", w.Code)
		}
	})
}

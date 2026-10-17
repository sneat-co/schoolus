package facade4schoolus

import (
	"context"
	"errors"
	"testing"

	"github.com/dal-go/dalgo/dal"
	"github.com/dal-go/record"
	"github.com/sneat-co/schoolus/backend/const4schoolus"
	"github.com/sneat-co/schoolus/backend/dal4schoolus"
	"github.com/sneat-co/schoolus/backend/dbo4schoolus"
	"github.com/sneat-co/sneat-core-modules/spaceus/dal4spaceus"
	"github.com/sneat-co/sneat-core-modules/spaceus/dbo4spaceus"
	"github.com/sneat-co/sneat-core-modules/spaceus/dto4spaceus"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/facade"
	"github.com/sneat-co/sneat-go-core/sneatcoretesting"
)

type mockTx struct {
	dal.ReadwriteTransaction
	exists   func(ctx context.Context, key *record.Key) (bool, error)
	insert   func(ctx context.Context, record record.Record, opts ...dal.InsertOption) error
	set      func(ctx context.Context, record record.Record) error
	get      func(ctx context.Context, record record.Record) error
	getMulti func(ctx context.Context, records []record.Record) error
}

func (m *mockTx) GetMulti(ctx context.Context, records []record.Record) error {
	if m.getMulti != nil {
		return m.getMulti(ctx, records)
	}
	if m.ReadwriteTransaction != nil {
		return m.ReadwriteTransaction.GetMulti(ctx, records)
	}
	return nil
}

type mockEmptyUserCtx struct {
	context.Context
}

func (mockEmptyUserCtx) User() facade.UserContext {
	return mockEmptyUser{}
}

func (mockEmptyUserCtx) Analytics() facade.UserAnalytics {
	return nil
}

type mockEmptyUser struct{}

func (mockEmptyUser) GetUserID() string { return "" }

func (m *mockTx) Exists(ctx context.Context, key *record.Key) (bool, error) {
	if m.exists != nil {
		return m.exists(ctx, key)
	}
	if m.ReadwriteTransaction != nil {
		return m.ReadwriteTransaction.Exists(ctx, key)
	}
	return false, nil
}

func (m *mockTx) Insert(ctx context.Context, record record.Record, opts ...dal.InsertOption) error {
	if m.insert != nil {
		return m.insert(ctx, record, opts...)
	}
	if m.ReadwriteTransaction != nil {
		return m.ReadwriteTransaction.Insert(ctx, record, opts...)
	}
	return nil
}

func (m *mockTx) Set(ctx context.Context, record record.Record) error {
	if m.set != nil {
		return m.set(ctx, record)
	}
	if m.ReadwriteTransaction != nil {
		return m.ReadwriteTransaction.Set(ctx, record)
	}
	return nil
}

func (m *mockTx) Get(ctx context.Context, record record.Record) error {
	if m.get != nil {
		return m.get(ctx, record)
	}
	if m.ReadwriteTransaction != nil {
		return m.ReadwriteTransaction.Get(ctx, record)
	}
	return nil
}

func TestCreateClass(t *testing.T) {
	origWorker := runSchoolusSpaceWorker
	defer func() { runSchoolusSpaceWorker = origWorker }()

	ctx := facade.NewContextWithUserID(context.Background(), "user1")
	req := CreateClassRequest{
		SpaceRequest:   spaceRequest(),
		Title:          "Biology",
		AcademicYearID: "2026",
	}

	t.Run("validate_error", func(t *testing.T) {
		_, err := CreateClass(ctx, CreateClassRequest{})
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})

	t.Run("worker_error", func(t *testing.T) {
		runSchoolusSpaceWorker = func(ctx facade.ContextWithUser, r dto4spaceus.SpaceRequest, w dal4schoolus.SchoolusModuleWorker) error {
			return errors.New("worker_failure")
		}
		_, err := CreateClass(ctx, req)
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})

	t.Run("success", func(t *testing.T) {
		db := sneatcoretesting.NewMemoryDB()
		seedSpace(t, db, "space1", "user1")
		params := dal4spaceus.NewSpaceModuleWorkerParams(
			const4schoolus.ExtensionID,
			dal4spaceus.NewSpaceWorkerParams(ctx.User(), "space1"),
			new(dbo4schoolus.SchoolusSpaceDbo),
		)
		runSchoolusSpaceWorker = func(c facade.ContextWithUser, r dto4spaceus.SpaceRequest, worker dal4schoolus.SchoolusModuleWorker) error {
			return db.RunReadwriteTransaction(ctx, func(txCtx context.Context, tx dal.ReadwriteTransaction) error {
				return worker(facade.NewContextWithUser(txCtx, ctx.User()), tx, params)
			})
		}
		resp, err := CreateClass(ctx, req)
		if err != nil || resp.ID == "" || resp.Dbo == nil {
			t.Fatalf("expected success, got err=%v, resp=%#v", err, resp)
		}
	})
}

func TestCreateClassTx_EdgeCases(t *testing.T) {
	const (
		spaceID = coretypes.SpaceID("space1")
		userID  = "user1"
	)
	db := sneatcoretesting.NewMemoryDB()
	seedSpace(t, db, spaceID, userID)
	ctx := facade.NewContextWithUserID(context.Background(), userID)
	req := CreateClassRequest{
		SpaceRequest:   spaceRequest(),
		Title:          "Art",
		AcademicYearID: "2026",
	}

	t.Run("get_records_error", func(t *testing.T) {
		params := dal4spaceus.NewSpaceModuleWorkerParams(
			const4schoolus.ExtensionID,
			dal4spaceus.NewSpaceWorkerParams(ctx.User(), spaceID),
			new(dbo4schoolus.SchoolusSpaceDbo),
		)
		tx := &mockTx{
			getMulti: func(ctx context.Context, records []record.Record) error {
				return errors.New("get_err")
			},
		}
		var resp CreateClassResponse
		err := createClassTx(ctx, req, tx, params, &resp)
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})

	t.Run("dbo_validate_error", func(t *testing.T) {
		params := dal4spaceus.NewSpaceModuleWorkerParams(
			const4schoolus.ExtensionID,
			dal4spaceus.NewSpaceWorkerParams(ctx.User(), spaceID),
			new(dbo4schoolus.SchoolusSpaceDbo),
		)
		emptyUserCtx := mockEmptyUserCtx{Context: context.Background()}
		var resp CreateClassResponse
		err := db.RunReadwriteTransaction(ctx, func(txCtx context.Context, tx dal.ReadwriteTransaction) error {
			return createClassTx(emptyUserCtx, req, tx, params, &resp)
		})
		if err == nil {
			t.Fatal("expected error from dbo.Validate, got nil")
		}
	})

	t.Run("new_generated_entry_error", func(t *testing.T) {
		params := dal4spaceus.NewSpaceModuleWorkerParams(
			const4schoolus.ExtensionID,
			dal4spaceus.NewSpaceWorkerParams(ctx.User(), spaceID),
			new(dbo4schoolus.SchoolusSpaceDbo),
		)
		err := db.RunReadwriteTransaction(ctx, func(txCtx context.Context, tx dal.ReadwriteTransaction) error {
			mtx := &mockTx{
				ReadwriteTransaction: tx,
				exists: func(ctx context.Context, key *record.Key) (bool, error) {
					return false, errors.New("exists_error")
				},
			}
			var resp CreateClassResponse
			return createClassTx(facade.NewContextWithUser(txCtx, ctx.User()), req, mtx, params, &resp)
		})
		if err == nil {
			t.Fatal("expected error from NewGeneratedClassEntry, got nil")
		}
	})

	t.Run("space_module_record_already_exists", func(t *testing.T) {
		params := dal4spaceus.NewSpaceModuleWorkerParams(
			const4schoolus.ExtensionID,
			dal4spaceus.NewSpaceWorkerParams(ctx.User(), spaceID),
			new(dbo4schoolus.SchoolusSpaceDbo),
		)
		// Seed space module entry
		if err := db.RunReadwriteTransaction(ctx, func(txCtx context.Context, tx dal.ReadwriteTransaction) error {
			return tx.Insert(txCtx, params.SpaceModuleEntry.Record)
		}); err != nil {
			t.Fatalf("seed space module entry: %v", err)
		}

		var resp CreateClassResponse
		err := db.RunReadwriteTransaction(ctx, func(txCtx context.Context, tx dal.ReadwriteTransaction) error {
			return createClassTx(facade.NewContextWithUser(txCtx, ctx.User()), req, tx, params, &resp)
		})
		if err != nil {
			t.Fatalf("expected nil error, got %v", err)
		}
		if len(params.SpaceModuleUpdates) == 0 {
			t.Fatal("expected SpaceModuleUpdates to have entries")
		}
	})

	t.Run("space_module_insert_error", func(t *testing.T) {
		params := dal4spaceus.NewSpaceModuleWorkerParams(
			const4schoolus.ExtensionID,
			dal4spaceus.NewSpaceWorkerParams(ctx.User(), spaceID),
			new(dbo4schoolus.SchoolusSpaceDbo),
		)
		insertCount := 0
		mtx := &mockTx{
			getMulti: func(ctx context.Context, records []record.Record) error {
				for _, r := range records {
					if r.Key().Collection() == "spaces" {
						r.SetError(nil)
						if s, ok := r.Data().(*dbo4spaceus.SpaceDbo); ok {
							s.UserIDs = []string{userID}
						}
					} else {
						r.SetError(record.ErrRecordNotFound)
					}
				}
				return nil
			},
			exists: func(ctx context.Context, key *record.Key) (bool, error) {
				return false, nil
			},
			insert: func(ctx context.Context, r record.Record, opts ...dal.InsertOption) error {
				insertCount++
				if insertCount == 1 {
					// class insert succeeds
					return nil
				}
				// space-module insert fails
				return errors.New("insert_space_module_err")
			},
		}
		var resp CreateClassResponse
		err := createClassTx(ctx, req, mtx, params, &resp)
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})
}

func TestEnrolStudent(t *testing.T) {
	origWorker := runSchoolusSpaceWorker
	defer func() { runSchoolusSpaceWorker = origWorker }()

	ctx := facade.NewContextWithUserID(context.Background(), "user1")
	req := EnrolStudentRequest{
		SpaceRequest:     spaceRequest(),
		StudentContactID: "contact1",
		ClassID:          "class1",
		AcademicYearID:   "2026",
	}

	t.Run("validate_error", func(t *testing.T) {
		_, err := EnrolStudent(ctx, EnrolStudentRequest{})
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})

	t.Run("worker_error", func(t *testing.T) {
		runSchoolusSpaceWorker = func(ctx facade.ContextWithUser, r dto4spaceus.SpaceRequest, w dal4schoolus.SchoolusModuleWorker) error {
			return errors.New("worker_failure")
		}
		_, err := EnrolStudent(ctx, req)
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})

	t.Run("dbo_validate_error", func(t *testing.T) {
		emptyUserCtx := mockEmptyUserCtx{Context: context.Background()}
		runSchoolusSpaceWorker = func(c facade.ContextWithUser, r dto4spaceus.SpaceRequest, w dal4schoolus.SchoolusModuleWorker) error {
			return w(emptyUserCtx, &mockTx{}, nil)
		}
		_, err := EnrolStudent(emptyUserCtx, req)
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})

	t.Run("generated_entry_error", func(t *testing.T) {
		mtx := &mockTx{
			exists: func(ctx context.Context, key *record.Key) (bool, error) {
				return false, errors.New("exists_err")
			},
		}
		runSchoolusSpaceWorker = func(c facade.ContextWithUser, r dto4spaceus.SpaceRequest, w dal4schoolus.SchoolusModuleWorker) error {
			return w(c, mtx, nil)
		}
		_, err := EnrolStudent(ctx, req)
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})

	t.Run("insert_error", func(t *testing.T) {
		mtx := &mockTx{
			insert: func(ctx context.Context, r record.Record, opts ...dal.InsertOption) error {
				return errors.New("insert_err")
			},
		}
		runSchoolusSpaceWorker = func(c facade.ContextWithUser, r dto4spaceus.SpaceRequest, w dal4schoolus.SchoolusModuleWorker) error {
			return w(c, mtx, nil)
		}
		_, err := EnrolStudent(ctx, req)
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})

	t.Run("success", func(t *testing.T) {
		db := sneatcoretesting.NewMemoryDB()
		seedSpace(t, db, "space1", "user1")
		runSchoolusSpaceWorker = func(c facade.ContextWithUser, r dto4spaceus.SpaceRequest, w dal4schoolus.SchoolusModuleWorker) error {
			return db.RunReadwriteTransaction(ctx, func(txCtx context.Context, tx dal.ReadwriteTransaction) error {
				return w(facade.NewContextWithUser(txCtx, ctx.User()), tx, nil)
			})
		}
		resp, err := EnrolStudent(ctx, req)
		if err != nil || resp.ID == "" || resp.Dbo == nil {
			t.Fatalf("expected success, got err=%v, resp=%#v", err, resp)
		}
	})
}

func TestMarkAttendance(t *testing.T) {
	origWorker := runSchoolusSpaceWorker
	defer func() { runSchoolusSpaceWorker = origWorker }()

	ctx := facade.NewContextWithUserID(context.Background(), "user1")
	req := MarkAttendanceRequest{
		SpaceRequest: spaceRequest(),
		LessonID:     "lesson1",
		EnrolmentID:  "enrolment1",
		Status:       dbo4schoolus.AttendancePresent,
	}

	t.Run("validate_error", func(t *testing.T) {
		_, err := MarkAttendance(ctx, MarkAttendanceRequest{})
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})

	t.Run("worker_error", func(t *testing.T) {
		runSchoolusSpaceWorker = func(ctx facade.ContextWithUser, r dto4spaceus.SpaceRequest, w dal4schoolus.SchoolusModuleWorker) error {
			return errors.New("worker_failure")
		}
		_, err := MarkAttendance(ctx, req)
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})

	t.Run("dbo_validate_error", func(t *testing.T) {
		emptyUserCtx := mockEmptyUserCtx{Context: context.Background()}
		runSchoolusSpaceWorker = func(c facade.ContextWithUser, r dto4spaceus.SpaceRequest, w dal4schoolus.SchoolusModuleWorker) error {
			return w(emptyUserCtx, &mockTx{}, nil)
		}
		_, err := MarkAttendance(emptyUserCtx, req)
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})

	t.Run("set_error", func(t *testing.T) {
		mtx := &mockTx{
			set: func(ctx context.Context, r record.Record) error {
				return errors.New("set_err")
			},
		}
		runSchoolusSpaceWorker = func(c facade.ContextWithUser, r dto4spaceus.SpaceRequest, w dal4schoolus.SchoolusModuleWorker) error {
			return w(c, mtx, nil)
		}
		_, err := MarkAttendance(ctx, req)
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})

	t.Run("success_default_and_custom_markedBy", func(t *testing.T) {
		db := sneatcoretesting.NewMemoryDB()
		seedSpace(t, db, "space1", "user1")
		runSchoolusSpaceWorker = func(c facade.ContextWithUser, r dto4spaceus.SpaceRequest, w dal4schoolus.SchoolusModuleWorker) error {
			return db.RunReadwriteTransaction(ctx, func(txCtx context.Context, tx dal.ReadwriteTransaction) error {
				return w(facade.NewContextWithUser(txCtx, ctx.User()), tx, nil)
			})
		}
		// Default markedBy
		resp, err := MarkAttendance(ctx, req)
		if err != nil || resp.ID != "lesson1__enrolment1" || resp.Dbo.MarkedByContactID != "user1" {
			t.Fatalf("expected success with default markedBy, got err=%v, resp=%#v", err, resp)
		}
		// Custom markedBy
		customReq := req
		customReq.MarkedByContactID = "teacher1"
		resp2, err := MarkAttendance(ctx, customReq)
		if err != nil || resp2.Dbo.MarkedByContactID != "teacher1" {
			t.Fatalf("expected success with custom markedBy, got err=%v, resp=%#v", err, resp2)
		}
	})
}

func TestRecordGrade(t *testing.T) {
	origWorker := runSchoolusSpaceWorker
	defer func() { runSchoolusSpaceWorker = origWorker }()

	ctx := facade.NewContextWithUserID(context.Background(), "user1")
	req := RecordGradeRequest{
		SpaceRequest: spaceRequest(),
		AssessmentID: "assessment1",
		EnrolmentID:  "enrolment1",
		Value:        95,
	}

	t.Run("validate_error", func(t *testing.T) {
		_, err := RecordGrade(ctx, RecordGradeRequest{})
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})

	t.Run("worker_error", func(t *testing.T) {
		runSchoolusSpaceWorker = func(ctx facade.ContextWithUser, r dto4spaceus.SpaceRequest, w dal4schoolus.SchoolusModuleWorker) error {
			return errors.New("worker_failure")
		}
		_, err := RecordGrade(ctx, req)
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})

	t.Run("dbo_validate_error", func(t *testing.T) {
		emptyUserCtx := mockEmptyUserCtx{Context: context.Background()}
		runSchoolusSpaceWorker = func(c facade.ContextWithUser, r dto4spaceus.SpaceRequest, w dal4schoolus.SchoolusModuleWorker) error {
			return w(emptyUserCtx, &mockTx{}, nil)
		}
		_, err := RecordGrade(emptyUserCtx, req)
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})

	t.Run("generated_entry_error", func(t *testing.T) {
		mtx := &mockTx{
			exists: func(ctx context.Context, key *record.Key) (bool, error) {
				return false, errors.New("exists_err")
			},
		}
		runSchoolusSpaceWorker = func(c facade.ContextWithUser, r dto4spaceus.SpaceRequest, w dal4schoolus.SchoolusModuleWorker) error {
			return w(c, mtx, nil)
		}
		_, err := RecordGrade(ctx, req)
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})

	t.Run("insert_error", func(t *testing.T) {
		mtx := &mockTx{
			insert: func(ctx context.Context, r record.Record, opts ...dal.InsertOption) error {
				return errors.New("insert_err")
			},
		}
		runSchoolusSpaceWorker = func(c facade.ContextWithUser, r dto4spaceus.SpaceRequest, w dal4schoolus.SchoolusModuleWorker) error {
			return w(c, mtx, nil)
		}
		_, err := RecordGrade(ctx, req)
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})

	t.Run("success_default_and_custom_gradedBy", func(t *testing.T) {
		db := sneatcoretesting.NewMemoryDB()
		seedSpace(t, db, "space1", "user1")
		runSchoolusSpaceWorker = func(c facade.ContextWithUser, r dto4spaceus.SpaceRequest, w dal4schoolus.SchoolusModuleWorker) error {
			return db.RunReadwriteTransaction(ctx, func(txCtx context.Context, tx dal.ReadwriteTransaction) error {
				return w(facade.NewContextWithUser(txCtx, ctx.User()), tx, nil)
			})
		}
		// Default gradedBy
		resp, err := RecordGrade(ctx, req)
		if err != nil || resp.ID == "" || resp.Dbo.GradedByContactID != "user1" {
			t.Fatalf("expected success with default gradedBy, got err=%v, resp=%#v", err, resp)
		}
		// Custom gradedBy
		customReq := req
		customReq.GradedByContactID = "teacher1"
		resp2, err := RecordGrade(ctx, customReq)
		if err != nil || resp2.Dbo.GradedByContactID != "teacher1" {
			t.Fatalf("expected success with custom gradedBy, got err=%v, resp=%#v", err, resp2)
		}
	})
}

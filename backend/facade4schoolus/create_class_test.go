package facade4schoolus

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/dal-go/dalgo/dal"
	"github.com/dal-go/record"
	"github.com/sneat-co/schoolus/backend/const4schoolus"
	"github.com/sneat-co/schoolus/backend/dal4schoolus"
	"github.com/sneat-co/schoolus/backend/dbo4schoolus"
	"github.com/sneat-co/sneat-core-modules/spaceus/dal4spaceus"
	"github.com/sneat-co/sneat-core-modules/spaceus/dbo4spaceus"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/facade"
	"github.com/sneat-co/sneat-go-core/models/dbmodels"
	"github.com/sneat-co/sneat-go-core/sneatcoretesting"
)

func TestCreateClassTxPersistsClassAndAggregateBrief(t *testing.T) {
	const (
		spaceID = coretypes.SpaceID("space1")
		userID  = "user1"
	)
	db := sneatcoretesting.NewMemoryDB()
	seedSpace(t, db, spaceID, userID)
	ctx := facade.NewContextWithUserID(context.Background(), userID)
	request := CreateClassRequest{
		SpaceRequest:      spaceRequest(),
		Title:             "  Beginners  ",
		SubjectID:         "subject1",
		AcademicYearID:    "2026",
		TeacherContactIDs: nil,
	}
	params := dal4spaceus.NewSpaceModuleWorkerParams(
		const4schoolus.ExtensionID,
		dal4spaceus.NewSpaceWorkerParams(ctx.User(), spaceID),
		new(dbo4schoolus.SchoolusSpaceDbo),
	)
	var response CreateClassResponse
	if err := db.RunReadwriteTransaction(ctx, func(txCtx context.Context, tx dal.ReadwriteTransaction) error {
		return createClassTx(facade.NewContextWithUser(txCtx, ctx.User()), request, tx, params, &response)
	}); err != nil {
		t.Fatalf("createClassTx() error = %v", err)
	}
	if response.ID == "" || response.Dbo == nil {
		t.Fatalf("response = %#v, want generated ID and DBO", response)
	}
	if response.Dbo.Title != "Beginners" || response.Dbo.Status != dbo4schoolus.ClassStatusActive {
		t.Fatalf("created DBO = %#v", response.Dbo)
	}
	if len(response.Dbo.TeacherContactIDs) != 0 {
		t.Fatalf("TeacherContactIDs = %#v, want empty slice", response.Dbo.TeacherContactIDs)
	}

	class := dal4schoolus.NewClassEntry(spaceID, response.ID, new(dbo4schoolus.ClassDbo))
	if err := db.Get(ctx, class.Record); err != nil {
		t.Fatalf("get created class: %v", err)
	}
	if class.Data.Title != "Beginners" || class.Data.CreatedBy != userID {
		t.Fatalf("stored class = %#v", class.Data)
	}

	module := dal4spaceus.NewSpaceModuleWorkerParams(
		const4schoolus.ExtensionID,
		dal4spaceus.NewSpaceWorkerParams(ctx.User(), spaceID),
		new(dbo4schoolus.SchoolusSpaceDbo),
	).SpaceModuleEntry
	if err := db.Get(ctx, module.Record); err != nil {
		t.Fatalf("get schoolus aggregate: %v", err)
	}
	brief := module.Data.Classes[response.ID]
	if brief == nil || brief.Title != "Beginners" || brief.Status != dbo4schoolus.ClassStatusActive {
		t.Fatalf("aggregate class brief = %#v", brief)
	}
}

func TestCreateClassTxReturnsInsertError(t *testing.T) {
	const (
		spaceID = coretypes.SpaceID("space1")
		userID  = "user1"
	)
	db := sneatcoretesting.NewMemoryDB()
	seedSpace(t, db, spaceID, userID)
	ctx := facade.NewContextWithUserID(context.Background(), userID)
	params := dal4spaceus.NewSpaceModuleWorkerParams(
		const4schoolus.ExtensionID,
		dal4spaceus.NewSpaceWorkerParams(ctx.User(), spaceID),
		new(dbo4schoolus.SchoolusSpaceDbo),
	)
	boom := errors.New("insert class")
	err := db.RunReadwriteTransaction(ctx, func(txCtx context.Context, tx dal.ReadwriteTransaction) error {
		return createClassTx(
			facade.NewContextWithUser(txCtx, ctx.User()),
			CreateClassRequest{SpaceRequest: spaceRequest(), Title: "Beginners", AcademicYearID: "2026"},
			&failingInsertTx{ReadwriteTransaction: tx, err: boom},
			params,
			&CreateClassResponse{},
		)
	})
	if !errors.Is(err, boom) {
		t.Fatalf("createClassTx() error = %v, want %v", err, boom)
	}
}

type failingInsertTx struct {
	dal.ReadwriteTransaction
	err error
}

func (v *failingInsertTx) Insert(context.Context, record.Record, ...dal.InsertOption) error {
	return v.err
}

func seedSpace(t *testing.T, db dal.DB, spaceID coretypes.SpaceID, userID string) {
	t.Helper()
	now := time.Now()
	space := &dbo4spaceus.SpaceDbo{
		SpaceBrief: dbo4spaceus.SpaceBrief{
			Type:   coretypes.SpaceTypeFamily,
			Status: dbmodels.StatusActive,
		},
		WithUserIDs: dbmodels.WithUserIDs{UserIDs: []string{userID}},
	}
	space.SetCreatedAt(now)
	space.SetCreatedBy(userID)
	space.IncreaseVersion(now, userID)
	entry := dbo4spaceus.NewSpaceEntryWithDbo(spaceID, space)
	if err := db.RunReadwriteTransaction(context.Background(), func(ctx context.Context, tx dal.ReadwriteTransaction) error {
		return tx.Insert(ctx, entry.Record)
	}); err != nil {
		t.Fatalf("seed space: %v", err)
	}
}

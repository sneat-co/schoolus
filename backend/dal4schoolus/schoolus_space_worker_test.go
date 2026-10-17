package dal4schoolus

import (
	"context"
	"errors"
	"testing"

	"github.com/dal-go/dalgo/dal"
	"github.com/dal-go/record"
	"github.com/sneat-co/schoolus/backend/dbo4schoolus"
	"github.com/sneat-co/sneat-core-modules/spaceus/dto4spaceus"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/facade"
)

func TestNewGeneratedEntry_Error(t *testing.T) {
	_, err := NewGeneratedClassEntry(context.Background(), &errIDTx{}, coretypes.SpaceID("space1"), &dbo4schoolus.ClassDbo{})
	if err == nil {
		t.Fatal("expected error from NewGeneratedClassEntry with errIDTx, got nil")
	}
}

type errIDTx struct {
	dal.ReadwriteTransaction
}

func (*errIDTx) Exists(context.Context, *record.Key) (bool, error) {
	return false, errors.New("exists_error")
}

func TestRunSchoolusSpaceWorker(t *testing.T) {
	orig := runModuleSpaceWorkerWithUserCtx
	defer func() { runModuleSpaceWorkerWithUserCtx = orig }()

	t.Run("success", func(t *testing.T) {
		called := false
		runModuleSpaceWorkerWithUserCtx = func(
			ctx facade.ContextWithUser,
			spaceID coretypes.SpaceID,
			extID coretypes.ExtID,
			spaceAggregate *dbo4schoolus.SchoolusSpaceDbo,
			worker SchoolusModuleWorker,
		) error {
			called = true
			return nil
		}

		err := RunSchoolusSpaceWorker(nil, dto4spaceus.SpaceRequest{SpaceID: "space1"}, nil)
		if err != nil || !called {
			t.Fatalf("expected nil error and called=true, got err=%v, called=%v", err, called)
		}
	})

	t.Run("error", func(t *testing.T) {
		runModuleSpaceWorkerWithUserCtx = func(
			ctx facade.ContextWithUser,
			spaceID coretypes.SpaceID,
			extID coretypes.ExtID,
			spaceAggregate *dbo4schoolus.SchoolusSpaceDbo,
			worker SchoolusModuleWorker,
		) error {
			return errors.New("worker_failure")
		}

		err := RunSchoolusSpaceWorker(nil, dto4spaceus.SpaceRequest{SpaceID: "space1"}, nil)
		if err == nil {
			t.Fatal("expected error, got nil")
		}
	})
}

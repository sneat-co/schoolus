package dal4schoolus

import (
	"context"
	"testing"

	"github.com/dal-go/dalgo/dal"
	"github.com/dal-go/record"
	"github.com/sneat-co/schoolus/backend/const4schoolus"
	"github.com/sneat-co/schoolus/backend/dbo4schoolus"
	"github.com/sneat-co/sneat-go-core/coretypes"
)

func TestEntryKeysUseSchoolusSpaceCollection(t *testing.T) {
	spaceID := coretypes.SpaceID("space1")
	tests := []struct {
		name       string
		collection string
		key        func(id string) keyCarrier
	}{
		{"class", const4schoolus.ClassesCollection, func(id string) keyCarrier { return NewClassEntry(spaceID, id, &dbo4schoolus.ClassDbo{}).Record }},
		{"enrolment", const4schoolus.EnrolmentsCollection, func(id string) keyCarrier { return NewEnrolmentEntry(spaceID, id, &dbo4schoolus.EnrolmentDbo{}).Record }},
		{"attendance", const4schoolus.AttendanceCollection, func(id string) keyCarrier {
			return NewAttendanceEntry(spaceID, id, &dbo4schoolus.AttendanceDbo{}).Record
		}},
		{"grade", const4schoolus.GradesCollection, func(id string) keyCarrier { return NewGradeEntry(spaceID, id, &dbo4schoolus.GradeDbo{}).Record }},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			complete := tt.key("item-1").Key()
			if complete.Collection() != tt.collection || complete.ID != "item-1" {
				t.Fatalf("complete key = collection %q, id %v", complete.Collection(), complete.ID)
			}
			assertSchoolusParents(t, complete, spaceID)

			incomplete := tt.key("").Key()
			if incomplete.Collection() != tt.collection || incomplete.ID != nil {
				t.Fatalf("incomplete key = collection %q, id %v", incomplete.Collection(), incomplete.ID)
			}
			assertSchoolusParents(t, incomplete, spaceID)
		})
	}
}

func TestGeneratedEntriesAllocateCompleteKeys(t *testing.T) {
	spaceID := coretypes.SpaceID("space1")
	tests := []struct {
		name       string
		collection string
		newEntry   func() (keyCarrier, error)
	}{
		{
			name:       "class",
			collection: const4schoolus.ClassesCollection,
			newEntry: func() (keyCarrier, error) {
				entry, err := NewGeneratedClassEntry(context.Background(), &freeIDTx{}, spaceID, &dbo4schoolus.ClassDbo{})
				return entry.Record, err
			},
		},
		{
			name:       "enrolment",
			collection: const4schoolus.EnrolmentsCollection,
			newEntry: func() (keyCarrier, error) {
				entry, err := NewGeneratedEnrolmentEntry(context.Background(), &freeIDTx{}, spaceID, &dbo4schoolus.EnrolmentDbo{})
				return entry.Record, err
			},
		},
		{
			name:       "grade",
			collection: const4schoolus.GradesCollection,
			newEntry: func() (keyCarrier, error) {
				entry, err := NewGeneratedGradeEntry(context.Background(), &freeIDTx{}, spaceID, &dbo4schoolus.GradeDbo{})
				return entry.Record, err
			},
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			entry, err := tt.newEntry()
			if err != nil {
				t.Fatalf("new generated entry: %v", err)
			}
			key := entry.Key()
			id, ok := key.ID.(string)
			if !ok || len(id) != 20 || key.Collection() != tt.collection {
				t.Fatalf("generated key = collection %q, id %#v", key.Collection(), key.ID)
			}
			assertSchoolusParents(t, key, spaceID)
		})
	}
}

type keyCarrier interface {
	Key() *record.Key
}

type freeIDTx struct {
	dal.ReadwriteTransaction
}

func (*freeIDTx) Exists(context.Context, *record.Key) (bool, error) {
	return false, nil
}

func assertSchoolusParents(t *testing.T, key *record.Key, spaceID coretypes.SpaceID) {
	t.Helper()
	module := key.Parent()
	if module == nil {
		t.Fatal("item key has no module parent")
	}
	moduleID, isModuleID := module.ID.(coretypes.ExtID)
	if module.Collection() != "ext" || !isModuleID || moduleID != const4schoolus.ExtensionID {
		t.Fatalf("module parent = %#v", module)
	}
	space := module.Parent()
	if space == nil {
		t.Fatal("module key has no space parent")
	}
	spaceKeyID, isSpaceID := space.ID.(string)
	if space.Collection() != "spaces" || !isSpaceID || spaceKeyID != string(spaceID) {
		t.Fatalf("space parent = %#v", space)
	}
}

package commands

import (
	"testing"
	"time"

	"app/models"
)

func TestLegacyVisitCreatedAtFallsBackToTheVisit(t *testing.T) {
	visited := time.Date(2020, 3, 4, 0, 0, 0, 0, time.UTC)
	checkedIn := time.Date(2020, 3, 4, 8, 30, 0, 0, time.UTC)

	for name, tc := range map[string]struct {
		created string
		visit   models.Visit
		want    time.Time
	}{
		"legacy creation time": {"2020-03-01 10:00:00", models.Visit{VisitDate: visited}, time.Date(2020, 3, 1, 10, 0, 0, 0, time.UTC)},
		"check-in time":        {"", models.Visit{VisitDate: visited, CheckedInAt: &checkedIn}, checkedIn},
		"visit date":           {"", models.Visit{VisitDate: visited}, visited},
	} {
		if got := legacyVisitCreatedAt(tc.created, tc.visit); !got.Equal(tc.want) {
			t.Errorf("%s: got %v, want %v", name, got, tc.want)
		}
	}
}
